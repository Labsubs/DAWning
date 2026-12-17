/* ============================================================================
   EQ Y FILTROS · las tablas de parámetros de Bandito y EQlibrum
   Delante de `DEVICES`, que las pide al construirse. EL ORDEN Y LAS CLAVES
   SON LO QUE GUARDA EL PROYECTO.
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.defineProperties(globalThis, { TUN_W: { get: () => TUN_W, enumerable: true, configurable: true }, TUN_H: { get: () => TUN_H, enumerable: true, configurable: true }, TUN_HIST: { get: () => TUN_HIST, enumerable: true, configurable: true }, DEVICES: { get: () => DEVICES, enumerable: true, configurable: true }, esModulador: { get: () => esModulador, enumerable: true, configurable: true } });
/* BANDITO. Los catorce niveles, de −48 dB —que es OFF— a +12, con su rótulo
   corto de la serigrafía del aparato; los dieciséis pasos del patrón, con un
   bit por banda (del segundo en adelante van `hidden`: la tabla de la guía no
   repite dieciséis veces la misma fila); y la secuencia y la salida. */
function bndParams() {
  const p = [];
  for (let i = 1; i <= BND_N; i++) p.push({ k: 'l' + i,
    n: i === 1 ? 'Paso bajo' : i === BND_N ? 'Paso alto' : 'Banda de ' + BND_ROT[i - 1] + ' Hz',
    min: BND_OFF, max: 12, d: 0, u: ' dB', off: BND_OFF + 0.1, bipolar: false, format: bndCifra,
    desliz: 1, alto: 128, corto: BND_ROT[i - 1], hidden: i > 1, sec: 'BANDAS' });
  p.push(
    { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'SALIDA' },
    { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
    { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' },
    /* El DRIVE: la ganancia de uno de los previos de RetrAmp, con sus modelos
       en el mismo orden (BANDITO · el DRIVE, en el worklet). */
    { k: 'drv', n: 'Drive', min: 0, max: BND_DRV_MAX, d: 0, u: ' dB', off: BND_DRV_OFF, sec: 'SALIDA' },
    { k: 'dmod', n: 'Previo', min: 0, max: 3, d: 0, step: 1, sw: ['CLASE A', 'DISCRETO', 'VÁLVULA', 'CONSOLA'], sinApagado: 1, sec: 'SALIDA' },
    { k: 'seq', n: 'Secuencia', min: 0, max: 1, d: 0, step: 1, sw: ['SECUENCIA', 'SECUENCIA'], sec: 'SECUENCIA' },
    { k: 'dir', n: 'Dirección', min: 0, max: 3, d: 0, step: 1, sw: ST_DIR, sinApagado: 1, sec: 'SECUENCIA' },
    { k: 'div', n: 'División', min: 0, max: 9, d: 7, step: 1, sw: LEFO_DIVN, sec: 'SECUENCIA' },
    { k: 'pasos', n: 'Pasos', min: 1, max: BND_PASOS, d: 8, step: 1, sec: 'SECUENCIA' },
    { k: 'glide', n: 'Glide', min: 0, max: 500, d: 30, step: 1, u: ' ms', sec: 'SECUENCIA' },
    { k: 'realce', n: 'Realce', min: 0, max: 24, d: 6, u: ' dB', sec: 'SECUENCIA' },
    { k: 'foco', n: 'Foco', min: 0, max: 100, d: 80, step: 1, u: ' %', sec: 'SECUENCIA' });
  for (let i = 1; i <= BND_PASOS; i++) p.push({ k: 's' + i, n: 'Paso ' + i, min: 0, max: (1 << BND_N) - 1,
    d: BND_PATRON[i - 1], step: 1, noauto: 1, hidden: i > 1, sec: 'PATRÓN' });
  return p;
}
/* La cifra de un deslizador: «+6», «−12,5», «OFF». Sin unidades, que en el
   ancho de un deslizador no caben y se cortaban. */
function bndCifra(v) {
  v = +v || 0;
  if (v <= BND_OFF + 0.1) return 'OFF';
  const r = Math.round(v * 2) / 2;
  return (r > 0 ? '+' : r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', ',');
}
/* La división, en pulsos, de su índice: la de Stepper y LeFou. */
function bndDivision(v) { return LEFO_DIV[Math.max(0, Math.min(LEFO_DIV.length - 1, Math.round(+v) || 0))]; }

/* EQLIBRUM. Ocho bandas de seis mandos —encendida, tipo, frecuencia,
   ganancia, Q y canal— y la que se mira, que no es un parámetro de sonido:
   va en la ficha para que el proyecto la guarde, y `set()` no la manda.
   De fábrica: un estante bajo, seis campanas y un estante alto, todas
   encendidas y a 0 dB, que es una curva plana: insertar y no tocar no cambia
   el sonido, sólo lo retrasa lo que retrasa el filtro, que la compensación de
   latencia absorbe. De la segunda banda en adelante, `hidden` en la guía. */
const EQL_F0 = [80, 160, 320, 640, 1280, 2560, 5120, 10000];
const EQL_T0 = [1, 0, 0, 0, 0, 0, 0, 2];
function eqlParams() {
  const p = [
    { k: 'banda', n: 'Banda', min: 0, max: EQL_N - 1, d: 0, step: 1, noauto: 1,
      sw: Array.from({ length: EQL_N }, (_, i) => 'BANDA ' + (i + 1)), sinApagado: 1,
      hook() { if (typeof renderChain === 'function') renderChain(); } },
    { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' },
    /* El analizador detrás de la curva, como el del EQ4: lo que SALE (POST)
       o lo que ENTRA (PRE). No cambia el sonido. */
    { k: 'spec', n: 'Espectro', min: 0, max: 2, d: 1, step: 1, sw: ['SIN ESPECTRO', 'POST', 'PRE'], noauto: 1, sec: 'SALIDA' }
  ];
  for (let i = 1; i <= EQL_N; i++) {
    const h = i > 1;
    p.push(
      { k: 'on' + i, n: 'Banda ' + i, min: 0, max: 1, d: 1, step: 1, sw: ['APAGADA', 'ACTIVA'], hidden: h, sec: 'BANDA' },
      { k: 't' + i, n: 'Tipo ' + i, min: 0, max: EQL_TIPOS.length - 1, d: EQL_T0[i - 1], step: 1, sw: EQL_TIPOS, hidden: h, sec: 'BANDA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'f' + i, n: 'Frecuencia ' + i, min: 20, max: 20000, d: EQL_F0[i - 1], u: ' Hz', log: 1, hidden: h, sec: 'BANDA' },
      { k: 'g' + i, n: 'Ganancia ' + i, min: -18, max: 18, d: 0, u: ' dB', hidden: h, sec: 'BANDA' },
      { k: 'q' + i, n: 'Q ' + i, min: 0.1, max: 18, d: i === 1 || i === EQL_N ? 0.71 : 1, log: 1, hidden: h, sec: 'BANDA' },
      { k: 'c' + i, n: 'Canal ' + i, min: 0, max: 2, d: 0, step: 1, sw: EQL_CANALES, sinApagado: 1, hidden: h, sec: 'BANDA' });
  }
  return p;
}

/* TUNING · el tamaño del visor y lo que guarda de historia (cinco segundos a
   47 lecturas por segundo). Delante de `DEVICES` porque la ficha lo lee. */
const TUN_W = 300, TUN_H = 168, TUN_HIST = 240;
const DEVICES = {
  strip: { cat: 'din',
    resumen: 'Tira de canal de consola',
    resumenEn: 'Console channel strip',
    n: 'Stripe', custom: 1, sc: 1,
    /* LATENCIA: la de lo que está puesto (`stripLatencia`): un previo, el
       compresor en FET u OPTO y el drive subido. `latK` son los mandos que la
       mueven —el motor recalcula la PDC sin reconstruir el grafo, y la PDC se
       desliza— y `latTope`, todo puesto, con lo que se dimensionan los
       retardos. Ver STRIP_PREVIOS en el worklet. */
    lat: p => stripLatencia(p),
    latTope: () => SOBRE8_LAT + 2 * SOBRE4_LAT,
    latK: ['pre', 'compOn', 'model', 'drive'],
    p: [
      /* ENTRADA. El PREVIO, el primero del canal: LIMPIO o uno de los cuatro
         de RetrAmp. Con un previo, el mando de Entrada es su GANANCIA; `hook`:
         cambiarlo vuelve a pintar el panel, que lo rotula así. */
      { k: 'pre', n: 'Previo', min: 0, max: 4, d: 0, step: 1, sw: ['LIMPIO', 'CLASE A', 'DISCRETO', 'VÁLVULA', 'CONSOLA'], sec: 'IN',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'gain', n: 'Entrada', min: -24, max: 24, d: 0, u: ' dB', sec: 'IN' },
      { k: 'phase', n: 'Fase', min: 0, max: 1, d: 0, step: 1, sw: ['Ø', '⦵'], sec: 'IN' },
      { k: 'hp', n: 'Paso alto', min: 20, max: 800, d: 20, u: ' Hz', log: 1, off: 21, sec: 'IN' },
      { k: 'lp', n: 'Paso bajo', min: 1000, max: 22000, d: 22000, u: ' Hz', log: 1, off: 21000, sec: 'IN' },
      /* SHAPE */
      { k: 'gate', n: 'Puerta', min: -80, max: 0, d: -80, u: ' dB', off: -79, sec: 'SHAPE' },
      { k: 'punch', n: 'Punch', min: -100, max: 100, d: 0, u: '%', sec: 'SHAPE' },
      { k: 'sustain', n: 'Sustain', min: -100, max: 100, d: 0, u: '%', sec: 'SHAPE' },
      /* EQ */
      { k: 'eqOn', n: 'EQ', min: 0, max: 1, d: 1, step: 1, sw: ['OFF', 'ON'], sec: 'EQ' },
      { k: 'eqChar', n: 'Carácter', min: 0, max: 1, d: 0, step: 1, sw: ['MODERN', 'VINTAGE'], sec: 'EQ' },
      { k: 'lowG', n: 'Graves', min: -15, max: 15, d: 0, u: ' dB', sec: 'EQ' },
      { k: 'lowF', n: 'Frec.', min: 20, max: 500, d: 100, u: ' Hz', log: 1, sec: 'EQ' },
      { k: 'lowBell', n: 'Tipo', min: 0, max: 1, d: 0, step: 1, sw: ['SHELF', 'BELL'], sec: 'EQ' },
      { k: 'lmG', n: 'Medio-bajo', min: -15, max: 15, d: 0, u: ' dB', sec: 'EQ' },
      { k: 'lmF', n: 'Frec.', min: 60, max: 2000, d: 500, u: ' Hz', log: 1, sec: 'EQ' },
      { k: 'lmQ', n: 'Q', min: 0.3, max: 6, d: 1, sec: 'EQ' },
      { k: 'hmG', n: 'Medio-alto', min: -15, max: 15, d: 0, u: ' dB', sec: 'EQ' },
      { k: 'hmF', n: 'Frec.', min: 500, max: 12000, d: 3000, u: ' Hz', log: 1, sec: 'EQ' },
      { k: 'hmQ', n: 'Q', min: 0.3, max: 6, d: 1, sec: 'EQ' },
      { k: 'hiG', n: 'Agudos', min: -15, max: 15, d: 0, u: ' dB', sec: 'EQ' },
      { k: 'hiF', n: 'Frec.', min: 1500, max: 20000, d: 10000, u: ' Hz', log: 1, sec: 'EQ' },
      { k: 'hiBell', n: 'Tipo', min: 0, max: 1, d: 0, step: 1, sw: ['SHELF', 'BELL'], sec: 'EQ' },
      /* COMPRESOR. Tres modelos: FET y OPTO son los de Compress —`CompFet` y
         `CompOptico`—, con sus mandos, sus rangos y sus valores de fábrica, y
         BUS es el compresor de siempre del canal. Lo que es de los tres
         —encendido, modelo, paralelo y el paso alto del disparo— va en COMP;
         lo de cada modelo, en la suya, que es como se agrupan en el menú de
         automatización y en la tabla de la guía.
         `hook`: cambiar de modelo vuelve a pintar el panel, que enseña sólo
         los mandos del modelo puesto. */
      { k: 'compOn', n: 'Comp', min: 0, max: 1, d: 1, step: 1, sw: ['OFF', 'ON'], sec: 'COMP' },
      { k: 'model', n: 'Modelo', min: 0, max: 2, d: 2, step: 1, sw: ['FET', 'OPTO', 'BUS'], sec: 'COMP',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'thr', n: 'Umbral', min: -50, max: 0, d: 0, u: ' dB', sec: 'BUS' },
      { k: 'ratio', n: 'Ratio', min: 1, max: 20, d: 4, u: ':1', sec: 'BUS' },
      { k: 'atk', n: 'Ataque', min: 0.1, max: 100, d: 10, u: ' ms', log: 1, sec: 'BUS' },
      { k: 'rel', n: 'Release', min: 20, max: 2000, d: 200, u: ' ms', log: 1, sec: 'BUS' },
      { k: 'par', n: 'Paralelo', min: 0, max: 100, d: 0, u: '%', sec: 'COMP' },
      { k: 'makeup', n: 'Makeup', min: -12, max: 24, d: 0, u: ' dB', sec: 'BUS' },
      { k: 'scHp', n: 'Disparo', min: 20, max: 800, d: 20, u: ' Hz', log: 1, sec: 'COMP' },
      { k: 'det', n: 'Detector', min: 0, max: 1, d: 0, step: 1, sw: ['PICO', 'RMS'], sec: 'BUS' },
      /* FET, a la manera del 1176. El ataque va en MICROsegundos: el número es
         el ataque medido con ratio 4, y la fábrica es la posición 4 de las
         siete del aparato, como el release. */
      { k: 'fIn', n: 'Entrada', min: -24, max: 24, d: 0, u: ' dB', sec: 'FET' },
      { k: 'fOut', n: 'Salida', min: -24, max: 24, d: 0, u: ' dB', sec: 'FET' },
      { k: 'fAtk', n: 'Ataque', min: 20, max: 800, d: 128, u: ' µs', log: 1, sec: 'FET' },
      { k: 'fRel', n: 'Release', min: 50, max: 1100, d: 235, u: ' ms', log: 1, sec: 'FET' },
      { k: 'fRat', n: 'Ratio', min: 0, max: 4, d: 0, step: 1, sw: ['4:1', '8:1', '12:1', '20:1', 'TODOS'], sec: 'FET' },
      /* OPTO, a la manera del LA-2A. Las dos posiciones del modo son una
         elección, ninguna es «apagado». */
      { k: 'oRed', n: 'Reducción', min: 0, max: 100, d: 45, sec: 'OPTO' },
      { k: 'oGan', n: 'Ganancia', min: -12, max: 30, d: 0, u: ' dB', sec: 'OPTO' },
      { k: 'oLim', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['COMPRIMIR', 'LIMITAR'], sinApagado: 1, sec: 'OPTO' },
      /* DRIVE Y SALIDA */
      { k: 'drive', n: 'Drive', min: 0, max: 100, d: 0, u: '%', sec: 'OUT' },
      { k: 'dchar', n: 'Carácter', min: 0, max: 100, d: 30, u: '%', sec: 'OUT' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'OUT' },
      { k: 'spec', n: 'Espectro', min: 0, max: 2, d: 1, step: 1, sw: ['SIN ESPECTRO', 'POST', 'PRE'], sec: 'EQ' }],
    build(ctx) {
      /* Dos entradas: la señal del canal y el disparo del compresor. La 1 va
         vacía mientras no se elija una fuente, y entonces el detector usa la
         propia señal, que es lo de siempre. */
      const node = nuevoWorklet(ctx, 'strip-proc', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit'
      });
      // toma para el analizador de espectro, después de todo el procesado
      const an = ctx.createAnalyser();
      an.fftSize = 4096;
      an.smoothingTimeConstant = 0.7;
      an.minDecibels = -100; an.maxDecibels = -3;
      try { node.connect(an); } catch (e) { globalThis.calla?.(e) }
      const h = {
        in: node, out: node, node, an,
        scIn: node,                    // el motor engancha aquí la pista de disparo
        meter: { i: 0, o: 0, g: 0 },
        set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); }
      };
      node.port.onmessage = e => { h.meter = e.data; };
      return h;
    }
  },
  oscope: {
    resumen: 'Osciloscopio',
    resumenEn: 'Oscilloscope',
    n: 'OSCope', custom: 1, fam: 'ana',
    p: [
      { k: 'time', n: 'Tiempo', min: 0.05, max: 60, d: 5, u: ' ms', log: 1 },   // el tope lo fija el búfer
      { k: 'gain', n: 'Amplitud', min: 0.1, max: 16, d: 1, log: 1, u: '×' },
      { k: 'trig', n: 'Disparo', min: 0, max: 2, d: 1, step: 1, sw: ['LIBRE', 'SUBIDA', 'BAJADA'] },
      { k: 'level', n: 'Nivel', min: -1, max: 1, d: 0 },
      { k: 'mode', n: 'Modo', min: 0, max: 2, d: 0, step: 1, sw: ['MONO', 'L + R', 'X / Y'] },
      { k: 'persist', n: 'Persistencia', min: 0, max: 0.95, d: 0.35 },
      { k: 'freeze', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'] }],
    build(ctx) {
      // pasa la señal intacta y se limita a observarla
      const g = ctx.createGain();
      const sp = ctx.createChannelSplitter(2);
      const anL = ctx.createAnalyser(), anR = ctx.createAnalyser();
      anL.fftSize = 32768; anR.fftSize = 32768;   // 683 ms a 48 kHz
      anL.smoothingTimeConstant = 0; anR.smoothingTimeConstant = 0;
      try { g.connect(sp); sp.connect(anL, 0); sp.connect(anR, 1); } catch (e) { globalThis.calla?.(e) }
      return {
        in: g, out: g, anL, anR,
        bufL: new Float32Array(anL.fftSize), bufR: new Float32Array(anR.fftSize),
        set() { }
      };
    }
  },
  marps: { cat: 'dist',
    resumen: 'Distorsiones y efectos inspirados en MI Warps',
    resumenEn: 'Distortions and effects inspired by MI Warps',
    n: 'Mars', sc: 1,
    lat: () => WP_LAT,                 // el FIR ×6; fija, ver `dRet` en MarpsProcessor
    layout: [
      /* El algoritmo se ELIGE en un desplegable, no se busca girando: son siete
         y el mando no tenía marcas. Lo pidió Lord Labsubs, y con ello se pierde
         el fundido entre algoritmos —está dicho en la guía—. */
      /* Sin rótulo de algoritmo: lo decía el mando cuando era un mando y no
         se leía en ningún sitio; con el desplegable puesto, repetirlo debajo
         es decir dos veces lo mismo. Lo pidió Lord Labsubs. */
      { t: 'MODULACIÓN',
        elige: { k: 'alg', opts: () => WARPS_NAMES.map((n, i) => [i / (WARPS_NAMES.length - 1), n]) },
        rows: [['lvl1', 'lvl2'], ['tim']] },
      { t: 'PORTADORA', fuente: 'Portadora externa', interna: 'Portadora interna', scArriba: 1,
        nota: 'con una pista elegida, la forma, el seguimiento y la frecuencia de abajo dejan de usarse',
        sw: ['shape', 'follow'], rows: [['freq', 'fine']] },
      /* En columna, una fila cada uno: así Mezcla cae con los cuatro niveles
         de arriba y Salida con Timbre. Dos mandos apilados ocupan además la
         mitad de ancho, y el alto ya lo fija la regla de Raids. */
      { t: 'SALIDA', rows: [['mix'], ['out']] }],
    p: [
      { k: 'alg', n: 'Algoritmo', min: 0, max: 1, d: 0.35 },
      { k: 'tim', n: 'Timbre', min: 0, max: 1, d: 0.5 },
      { k: 'lvl1', n: 'Nivel entrada', min: 0, max: 1, d: 0.6 },
      { k: 'lvl2', n: 'Nivel portad.', min: 0, max: 1, d: 0.6 },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1 },
      { k: 'shape', n: 'Forma', min: 0, max: 3, d: 0, step: 1, sw: ['SENO', 'TRIÁNGULO', 'DIENTE', 'CUADRADA'] },
      { k: 'follow', n: 'Seguimiento', min: 0, max: 1, d: 0, step: 1, sw: ['FIJA', 'SIGUE AL TONO'] },
      /* Hasta 0,01 Hz: por debajo de lo audible la portadora deja de ser un tono
         y pasa a ser una modulación lenta —un plegador que respira, un anillo
         que late—. Casi seis décadas de recorrido, así que logarítmico o los
         primeros hercios no se pueden tocar. */
      { k: 'freq', n: 'Frecuencia', min: 0.01, max: 8000, d: 220, u: ' Hz', log: 1 },
      { k: 'fine', n: 'Fino', min: -1200, max: 1200, d: 0, u: ' ct' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'marps-proc', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit'
      });
      // la entrada 1 es la portadora externa; el motor la engancha si hay fuente
      return { in: node, out: node, node, scIn: node, set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); } };
    }
  },
  /* ============================ EQ4 ============================
     El ecualizador del Labstrip, suelto, con su visor. Comparte con él la
     tabla de parámetros y las dos funciones de coeficientes del worklet, así
     que suena exactamente igual y la curva del visor dice la verdad para los
     dos sin una línea de diferencia.
     Sustituye a EQ3, que tenía tres bandas fijas y ningún visor.
     ================================================================= */
  eq4: { cat: 'eq',
    resumen: 'Ecualizador de cuatro bandas',
    resumenEn: 'Four-band equaliser',
    n: 'EQFour', custom: 1, p: [
      { k: 'eqOn', n: 'EQ', min: 0, max: 1, d: 1, step: 1, sw: ['OFF', 'ON'] },
      { k: 'eqChar', n: 'Carácter', min: 0, max: 1, d: 0, step: 1, sw: ['MODERN', 'VINTAGE'] },
      { k: 'hp', n: 'Paso alto', min: 20, max: 800, d: 20, u: ' Hz', log: 1, off: 21 },
      { k: 'lp', n: 'Paso bajo', min: 1000, max: 22000, d: 22000, u: ' Hz', log: 1, off: 21000 },
      { k: 'lowG', n: 'Graves', min: -15, max: 15, d: 0, u: ' dB' },
      { k: 'lowF', n: 'Frec.', min: 20, max: 500, d: 100, u: ' Hz', log: 1 },
      { k: 'lowBell', n: 'Tipo', min: 0, max: 1, d: 0, step: 1, sw: ['SHELF', 'BELL'] },
      { k: 'lmG', n: 'Medio-bajo', min: -15, max: 15, d: 0, u: ' dB' },
      { k: 'lmF', n: 'Frec.', min: 60, max: 2000, d: 500, u: ' Hz', log: 1 },
      { k: 'lmQ', n: 'Q', min: 0.3, max: 6, d: 1 },
      { k: 'hmG', n: 'Medio-alto', min: -15, max: 15, d: 0, u: ' dB' },
      { k: 'hmF', n: 'Frec.', min: 500, max: 12000, d: 3000, u: ' Hz', log: 1 },
      { k: 'hmQ', n: 'Q', min: 0.3, max: 6, d: 1 },
      { k: 'hiG', n: 'Agudos', min: -15, max: 15, d: 0, u: ' dB' },
      { k: 'hiF', n: 'Frec.', min: 1500, max: 20000, d: 10000, u: ' Hz', log: 1 },
      { k: 'hiBell', n: 'Tipo', min: 0, max: 1, d: 0, step: 1, sw: ['SHELF', 'BELL'] },
      { k: 'out', n: 'Nivel', min: -24, max: 24, d: 0, u: ' dB' },
      { k: 'spec', n: 'Espectro', min: 0, max: 2, d: 1, step: 1, sw: ['SIN ESPECTRO', 'POST', 'PRE'] }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'eq4-proc', WK_ESTEREO);
      /* La toma del analizador POST cuelga del nodo, igual que en el Labstrip;
         la PRE la engancha `stripAnalyser()` al `_in` que pone el motor. */
      const an = ctx.createAnalyser();
      an.fftSize = 4096;
      an.smoothingTimeConstant = 0.7;
      an.minDecibels = -100; an.maxDecibels = -3;
      try { node.connect(an); } catch (e) { globalThis.calla?.(e) }
      return { in: node, out: node, node, an, set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); } };
    }
  },

  filter: { cat: 'eq',
    resumen: 'Filtro de cinco modelos, con seguidor de envolvente',
    resumenEn: 'Five-model filter with envelope follower',
    /* `sc: 1` dice que el dispositivo tiene disparo externo. Lo que engancha
       la cadena lateral son `dev.sc` —la pista elegida, que vive en el
       proyecto— y `scIn`, el nodo donde el motor la enchufa; pero desde el
       22-sep-2026 esta marca SÍ se lee: `calcularPDC` trabaja sobre el
       proyecto, sin nodos, y es lo único que le dice qué dispositivos tienen
       una segunda entrada que alinear. `probar_pdc` comprueba que los que la
       declaran son exactamente los que devuelven `scIn`. */
    n: 'Filtr', sc: 1,
    /* Los modelos analógicos corren a ×4 (`Sobre(4)`); el LIMPIO sale con el
       mismo retraso. Fija, cambie el modelo o no. */
    lat: () => SOBRE4_LAT,
    layout: [
      { t: 'FILTRO', sw: ['mod', 'type'], cols: [['freq', 'q'], ['drv', 'out']] },
      /* El desplegable de fuente es el mismo que el de la portadora de Marps y
         el de la cadena lateral del Labstrip: una pieza, tres usos. */
      { t: 'SEGUIDOR', selBarra: 1, fuente: 'Disparo externo', interna: 'Disparo interno: lo mueve la señal de aquí',
        nota: 'con una pista elegida, lo que abre y cierra el filtro es esa señal, y lo que se filtra sigue siendo lo de aquí',
        rows: [['env', 'atk', 'rel']] }],
    p: [
      /* LOS CINCO MODELOS, los mismos de Modulor y de Raids. `hook` repinta la
         cadena porque cambiar de modelo cambia lo que el panel DIBUJA —qué
         respuestas ofrece el conmutador de al lado—, y eso no se refresca desde
         dentro del botón. Y si la respuesta puesta no la tiene el modelo nuevo,
         cae al paso bajo ANTES de repintar. */
      { k: 'mod', n: 'Modelo', min: 0, max: 4, d: 0, step: 1, sw: FIL_MODELOS,
        hook(dev, v) {
          const nT = FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(v) || 0))];
          if (FILTR_TIPOS.indexOf(dev.params.type) >= nT) {
            dev.params.type = FILTR_TIPOS[0];
            applyDev(dev, 'type', FILTR_TIPOS[0], false);
          }
          if (typeof renderChain === 'function') renderChain();
        } },
      { k: 'type', n: 'Tipo', opts: FILTR_TIPOS, rotulos: FILTR_ROTULOS, d: 'lowpass',
        nDe: dev => FIL_MOD_NT[Math.max(0, Math.min(FIL_MOD_NT.length - 1, Math.round(dev.params.mod) || 0))] },
      { k: 'freq', n: 'Frecuencia', min: 20, max: 20000, d: 20000, u: 'Hz', log: 1 },
      { k: 'q', n: 'Resonancia', min: 0.1, max: 20, d: 0.7 },
      /* EN CENTÉSIMAS y no en hercios: el oído oye el barrido en octavas, y
         1200 centésimas son una octava valga lo que valga el corte. En hercios
         el mismo mando barrería muchísimo arriba y nada abajo. En negativo el
         filtro se CIERRA con la señal, que es la otra mitad del efecto. */
      /* Diez octavas, que es justo lo que recorre el mando de Frecuencia: con
         cuatro no se podía abrir del todo un filtro que partiera de 80 Hz. */
      { k: 'env', n: 'Cantidad', min: -12000, max: 12000, d: 0, u: ' ct' },
      { k: 'atk', n: 'Ataque', min: 0.0005, max: 0.5, d: 0.01, u: ' s', log: 1 },
      { k: 'rel', n: 'Caída', min: 0.01, max: 2, d: 0.2, u: ' s', log: 1 },
      /* Cuánto se empuja la señal contra la no linealidad del modelo, igual que
         en Modulor: de 1 a 12 es lo que entra en el `tanh`. En el LIMPIO no hay
         ninguna y el mando no hace nada; se deja a la vista —en vez de esconderlo
         como hace Modulor— porque aquí la sección tiene tres mandos y quitarle
         uno la descuadraría con SEGUIDOR, que tiene tres. Nace a CERO en los
         cinco modelos: insertar un Filtr analógico no ensucia nada hasta que
         se sube. */
      { k: 'drv', n: 'Empuje', min: 0, max: 100, d: 0, u: ' %' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx) {
      const f = nuevoWorklet(ctx, 'filtr-proc', WK_ESTEREO);
      const sal = nodoSalida(ctx); f.connect(sal.g);
      /* El filtro ya no puede ser el nodo de ENTRADA: el seguidor tiene que
         beber de lo mismo que él, y desde el biquad sólo se puede tomar lo que
         ya salió filtrado. Un GainNode a la entrada no añade ni una muestra de
         retardo —el grafo es síncrono— y da el punto de derivación. */
      const g = ctx.createGain();
      g.connect(f);
      const det = nuevoWorklet(ctx, 'envfol-proc',
        { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [1] });
      /* LA CANTIDAD ES LA GANANCIA DE ESTA CONEXIÓN. Por eso se automatiza con
         rampas exactas como los otros dos, sin escribir nada por mensajes. */
      const amt = ctx.createGain(); amt.gain.value = 0;
      /* AL PARÁMETRO DEL WORKLET, igual que iba al del biquad: un worklet también
         expone AudioParams y también aceptan una conexión de audio. Ésa es la
         razón de que meter el filtro dentro no le haya costado nada al seguidor
         ni a la automatización. */
      g.connect(det); det.connect(amt); amt.connect(f.parameters.get('detune'));
      /* La CANTIDAD no salta al moverla, como los mandos de WS01/W: de golpe al
         montar y deslizándose después. Con `value` cada paso del mando era un
         escalón del corte, y con el seguidor abierto se oía. */
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      return {
        in: g, out: sal.g,
        scIn: det,                 // el motor engancha aquí la pista de disparo
        /* `param` es cómo un dispositivo dice «detrás de este mando hay un
           AudioParam de verdad». La automatización lo usa para programar
           rampas exactas en el hilo de audio en vez de escribir el valor al
           ritmo del reloj. Sólo vale cuando el mando mueve UN parámetro:
           el tono de Dalai toca tres filtros a la vez y por eso no lo declara. */
        param(k) {
          if (k === 'freq') return { p: f.parameters.get('freq'), lin: true };
          if (k === 'q') return { p: f.parameters.get('q'), lin: true };
          if (k === 'drv') return { p: f.parameters.get('drv'), lin: true };
          if (k === 'env') return { p: amt.gain, lin: true };
          return null;
        },
        set(k, v) {
          /* EL TIPO VIAJA COMO NÚMERO y se guarda como PALABRA: el proyecto trae
             'bandpass' y no un 2 que mañana signifique otra cosa, y el hilo de
             audio no quiere cadenas. */
          if (k === 'type') f.port.postMessage({ t: 'p', k: 'type',
            v: Math.max(0, FILTR_TIPOS.indexOf(v)) });
          else if (k === 'mod') f.port.postMessage({ t: 'p', k: 'mod', v: +v });
          /* SIN ESCALONES (16-nov-2026). Con `value` cada paso del mando era un
             salto del corte, y el ratón llega a saltos: un evento por fotograma
             y unos 60 centésimas por píxel. Un mando MIDI no los tenía porque
             entra por `ponerValorDev`, con una rampa. Aquí la misma, algo más
             larga en el corte y la resonancia —15 ms, lo que hay entre dos
             fotogramas—, para que un arrastre sea un barrido. Al montar, de
             golpe. */
          else if (k === 'freq' || k === 'q' || k === 'drv') {
            const ap = f.parameters.get(k);
            if (listo) ap.setTargetAtTime(+v, ctx.currentTime, k === 'drv' ? 0.005 : 0.015);
            else ap.value = +v;
          }
          else if (k === 'env') { if (listo) amt.gain.setTargetAtTime(+v, ctx.currentTime, 0.005); else amt.gain.value = +v; }
          else if (k === 'out') sal.poner(v);
          else det.port.postMessage({ t: 'p', k, v: +v });
        }
      };
    }
  },
  /* ==========================================================================
     EQ Y FILTROS · los cuatro de la categoría que llegaron el 1-nov-2026
     Lo pidió Lord Labsubs: «La sección de EQ y filtros solo contiene 2
     dispositivos…» y, de las ideas, eligió el banco de filtros al modo del
     Moog 914 con un secuenciador, la paramétrica de ocho bandas de fase lineal
     con M/S, el filtro de DJ y el rotador de fase, con sus nombres: Bandito,
     EQlibrum, Shavr y RotEQ. Las cuentas que comparten con el worklet, en el
     banner EQ Y FILTROS · lo que comparten la interfaz y el worklet; los
     visores y lo que se toca en ellos, en EQ Y FILTROS · los visores.
     ========================================================================== */

  /* ---- SHAVR · el filtro de DJ ----
     Un mando grande en el centro de la pastilla, que es el gesto entero del
     dispositivo: a la izquierda cierra un paso bajo, a la derecha abre un paso
     alto, y en el centro no hace nada —la señal pasa tal cual, muestra a
     muestra—. Doble clic lo devuelve al centro, como a cualquier mando.
     Sin latencia: un SVF no retrasa. */
  shavr: { cat: 'eq',
    resumen: 'Filtro de DJ de un solo mando',
    resumenEn: 'One-knob DJ filter',
    n: 'Shavr',
    p: [
      { k: 'f', n: 'Filtro', min: -100, max: 100, d: 0, format: v => shvCifra(v) },
      { k: 'res', n: 'Resonancia', min: 0, max: 100, d: 25, step: 1, u: ' %' },
      { k: 'pend', n: 'Pendiente', min: 0, max: 1, d: 1, step: 1, sw: ['12 dB', '24 dB'], sinApagado: 1 },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }
    ],
    /* Perezoso, porque `shvMando` vive en un bloque que se carga después. */
    layout: () => [
      { t: 'FILTRO', propio: shvMando },
      { t: 'TONO', sw: ['pend'], cols: [['res', 'out']], visor: { lado: 1, w: 176, h: 118 } }
    ],
    build(ctx, host, dev) {
      const p0 = {}; DEVICES.shavr.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      return buildWorkletEstereo(ctx, 'shavr-proc', null, { p: p0 });
    }
  },

  /* ---- ROTEQ · el rotador de fase ----
     Etapas, Frecuencia, Q y Polaridad. De fábrica con CERO etapas: insertar
     y no tocar no cambia nada, ni la fase. El visor dibuja la fase que gira,
     con las mismas cuentas que el worklet (`rotCoefs`, `rotFase1`). */
  /* PdFX: un parche de Pure Data como efecto (ver PDBOX · PURE DATA DENTRO).
     El parche y sus otros archivos van en el proyecto, en parámetros de texto
     que no se automatizan; las macros son ocho mandos de 0 a 1 que el parche
     traduce a lo suyo. */
  pdbox: { cat: 'util',
    resumen: 'Pure Data dentro: un parche de Pd como efecto', resumenEn: 'Pure Data inside: a Pd patch as an effect', n: 'PdFX',
    /* Con un bloque que no es múltiplo de 64, el procesador va por celdas de 64
       y un efecto saca la suya una celda después (ver `porCeldas` en el
       worklet): la PDC la cuenta, como la de EQLin (`LAT_Q`, 5-dic-2026). */
    lat: () => (LAT_Q % 64 ? 64 : 0),
    p: [
      { k: 'pd', n: 'Parche', d: '', hidden: 1, noauto: 1 },
      { k: 'pdf', n: 'Archivos del parche', d: '', hidden: 1, noauto: 1 },
      { k: 'pdn', n: 'Nombre del parche', d: '', hidden: 1, noauto: 1 },
      { k: 'm1', n: 'Macro 1', min: 0, max: 1, d: 0.5 }, { k: 'm2', n: 'Macro 2', min: 0, max: 1, d: 0.5 },
      { k: 'm3', n: 'Macro 3', min: 0, max: 1, d: 0.5 }, { k: 'm4', n: 'Macro 4', min: 0, max: 1, d: 0.5 },
      { k: 'm5', n: 'Macro 5', min: 0, max: 1, d: 0.5 }, { k: 'm6', n: 'Macro 6', min: 0, max: 1, d: 0.5 },
      { k: 'm7', n: 'Macro 7', min: 0, max: 1, d: 0.5 }, { k: 'm8', n: 'Macro 8', min: 0, max: 1, d: 0.5 }
    ],
    layout: () => [
      { t: 'PARCHE', propio: (d, ap) => pdTira(d, ap) },
      { t: 'MACROS', propio: (d, ap) => pdMandos(d, ap) }
    ],
    build(ctx, host, dev) { return pdBuild(ctx, host, dev); }
  },
  roteq: { cat: 'eq',
    resumen: 'Rotador de fase: pasa-todo en cascada',
    resumenEn: 'Phase rotator: cascaded all-pass',
    n: 'RotEQ',
    p: [
      { k: 'et', n: 'Etapas', min: 0, max: ROT_MAX, d: 0, step: 1, off: 0 },
      { k: 'f', n: 'Frecuencia', min: 20, max: 20000, d: 200, u: ' Hz', log: 1 },
      { k: 'q', n: 'Q', min: 0.1, max: 4, d: 0.7, log: 1 },
      { k: 'pol', n: 'Polaridad', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'INVERTIDA'], sinApagado: 1 }
    ],
    layout: () => [
      { t: 'ROTACIÓN', sw: ['pol'], swDer: 1, rows: [['et', 'f', 'q']], propio: (d, ap) => rotBoton(d, ap), visor: { w: 236, h: 96 } }
    ],
    build(ctx, host, dev) {
      const p0 = {}; DEVICES.roteq.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      return buildWorkletEstereo(ctx, 'roteq-proc', null, { p: p0 });
    }
  },

  /* ---- BANDITO · el banco de filtros fijos con su secuenciador ----
     Las catorce bandas del Moog 914 en deslizadores, que es como se leen —un
     espectro—, y debajo del todo la RESONANCIA, que el aparato no tiene. La
     SECUENCIA enciende en cada paso las bandas de su columna del PATRÓN: una
     rejilla de catorce filas por dieciséis pasos que se pinta con el ratón.
     Los pasos son números de catorce bits y no se automatizan: un carril de
     un número así no se puede dibujar. */
  bandito: { cat: 'eq',
    resumen: 'Banco de filtros fijos al modo del Moog 914',
    resumenEn: 'Fixed filter bank after the Moog 914',
    n: 'Bandito', p: bndParams(),
    layout: dev => [
      { t: 'BANDAS', rows: [Array.from({ length: BND_N }, (_, i) => 'l' + (i + 1))] },
      { t: 'PATRÓN', propio: bndRejilla, bloque: 1 },
      { t: 'SECUENCIA', sw: ['seq', 'dir'], swAbajo: 1,
        elige: { k: 'div', opts: () => LEFO_DIVN.map((n, i) => [i, n]) },
        cols: [['pasos', 'glide'], ['realce', 'foco']],
        botones: [{ t: 'Random', ico: MM_DADO,
          h: 'Sortea el patrón de los dieciséis pasos. No toca los niveles, la longitud ni la división.',
          fn: () => { bndRandom(dev); renderChain(); } }] },
      { t: 'SALIDA', sw: ['dmod'], swAbajo: 1, cols: [['res', 'mix'], ['drv', 'out']] }
    ],
    /* El Drive corre a ×4 con `Sobre(4)`, y lo que no pasa por él va por una
       línea igual: 36 muestras, fijas, con el Drive en OFF también. */
    lat: () => SOBRE4_LAT,
    build(ctx, host, dev) {
      const p0 = {}; DEVICES.bandito.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      p0.divb = bndDivision(p0.div); p0.bpm = host && host.bpm ? host.bpm() : 120;
      const h = buildWorkletEstereo(ctx, 'bandito-proc', null, { p: p0 });
      const mandar = h.set;
      h.set = (k, v) => { if (k === 'div') mandar('divb', bndDivision(v)); else mandar(k, v); };
      /* Declarar `transporte` es lo que hace que el motor le mande el ancla. */
      h.transporte = a => h.node.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on });
      /* Y `retune`, el tempo con el que corre suelto con el transporte parado. */
      h.retune = () => mandar('bpm', host && host.bpm ? host.bpm() : 120);
      h.paso = -1;
      h.node.port.onmessage = e => { if (e.data && e.data.t === 'paso') h.paso = e.data.i; };
      return h;
    }
  },

  /* ---- EQLIBRUM · la paramétrica de ocho bandas de fase lineal ----
     UNA BANDA CADA VEZ, como EQDyn: la curva arriba, con los ocho puntos que
     se arrastran, y debajo los mandos de la banda elegida —la que se pulsa en
     la curva o con BANDA—. Cada tipo enseña los mandos que tiene: una muesca
     no tiene ganancia y un paso de 24 dB, Q.
     LA LATENCIA ES FIJA y la declara la ficha con la misma cuenta que el
     worklet (`eqlLat`). EL FILTRO SE DISEÑA AQUÍ, en el hilo principal
     (`eqlNucleo`), y viaja hecho: al moverse un mando se rehace a lo sumo
     cada 25 ms en vivo, y en un render fuera de línea en el acto. */
  eqlibrum: { cat: 'eq',
    resumen: 'Paramétrica de ocho bandas de fase lineal, con M/S',
    resumenEn: 'Eight-band linear-phase parametric, with M/S',
    n: 'EQLin', p: eqlParams(),
    /* Con un Bloque de proceso que no es múltiplo de 128 (32, 64, 96), la
       convolución va por sus colas y saca una celda más de retardo (ver
       EQLIN en el worklet): la PDC la cuenta (`LAT_Q`, 30-nov-2026). */
    lat: (p, sr) => eqlLat(sr) + (LAT_Q % 128 ? 128 : 0),
    layout: dev => {
      const i = Math.max(1, Math.min(EQL_N, Math.round(+dev.params.banda || 0) + 1)), k = s => s + i;
      const T0 = eqlTipo(dev.params['t' + i]);
      const fila = [k('f')].concat(T0.gan ? [k('g')] : [], T0.q ? [k('q')] : []);
      return [
        { t: 'CURVA', propio: eqlVisor, bloque: 1 },
        { t: 'BANDA', sw: ['banda', k('on'), k('c')], elige: { k: k('t'), opts: () => EQL_TIPOS.map((n, j) => [j, n]), ancho: 132 },
          rows: [fila.map(x => [x, x[0] === 'f' ? 'Frecuencia' : x[0] === 'g' ? 'Ganancia' : 'Q'])] },
        { t: 'SALIDA', sw: ['spec'], cols: [['out']] }
      ];
    },
    build(ctx, host, dev) {
      const prm = Object.assign({}, dev && dev.params);
      DEVICES.eqlibrum.p.forEach(d => { if (prm[d.k] === undefined) prm[d.k] = d.d; });
      const sr = ctx.sampleRate, nodo = nuevoWorklet(ctx, 'eqlibrum-proc',
        Object.assign({ processorOptions: { nuc: eqlNucleo(prm, sr) } }, WK_ESTEREO));
      const fuera = esFueraDeLinea(ctx);
      let to = 0;
      const rehacer = () => { to = 0; nodo.port.postMessage({ t: 'nuc', nuc: eqlNucleo(prm, sr) }); };
      return {
        in: nodo, out: nodo, node: nodo,
        set(k, v) {
          if (k === 'banda' || k === 'spec') return;
          prm[k] = +v;
          if (fuera) { rehacer(); return; }
          if (!to) to = setTimeout(rehacer, 25);
        }
      };
    }
  },

  /* ==========================================================================
     EQRES · el supresor de resonancias
     Pedido por Lord Labsubs el 13-nov-2026 («un plugin de EQ de esos que
     corrigen problemas de resonancias»), con cuatro repositorios de
     referencia; el planteamiento, en `claude/eqres.md`, y las tres fases a la
     vez el 15-nov-2026. El DSP, en el worklet (banner EQRES); lo que comparten
     los dos lados, en EQRES · lo que comparten la interfaz y el worklet; el
     visor y lo que se toca en él, en EQRES · el visor.
     DE FÁBRICA NO HACE NADA: la Profundidad nace a 0 —lo eligió él— y la
     salida es la entrada, retrasada lo que mide la FFT, muestra a muestra.
     LA LATENCIA la declara la ficha con la misma cuenta que el worklet
     (`erLat`): la de la FFT en ESPECTRAL y nada en CERO LATENCIA; la mueven el
     MOTOR y la RESOLUCIÓN (`latK`) y la PDC se desliza.
     Los seis nodos de la curva de sensibilidad son doce mandos escondidos —la
     frecuencia, que no se automatiza, y la ganancia, que sí— que se tocan en
     el visor; el SOLO es de qué nodo, y tampoco se automatiza.
     ========================================================================== */
  eqres: { cat: 'eq',
    resumen: 'Supresor de resonancias espectral',
    resumenEn: 'Spectral resonance suppressor',
    n: 'EQRes', sc: 1,
    lat: (p, sr) => erLat(p, sr),
    latTope: sr => erNfft(2, sr),
    latK: ['lat0', 'res'],
    p: erParams(),
    /* RESOLUCIÓN sólo en ESPECTRAL —el banco no tiene—, y la profundidad y el
       rango de la clave sólo con una clave puesta: un mando que no hace nada
       con lo elegido no se enseña. */
    layout: dev => {
      const esp = !(+dev.params.lat0 > 0.5);
      return [
        { t: 'DETECCIÓN', sw: ['modo', 'ref'], cols: [['umb', 'nit'], ['fmin', 'fmax']] },
        { t: 'REDUCCIÓN', cols: [['prof', 'atk'], ['lib']] },
        { t: 'ESPECTRO', propio: erVisor, bloque: 1 },
        { t: 'ESTÉREO', sw: ['est'], cols: [['enl', 'equ']] },
        { t: 'CLAVE', fuente: 'Clave', vacia: 'NINGUNA', interna: 'Sin clave', scArriba: 1, cols: dev.sc ? [['kd', 'kr']] : [] },
        { t: 'SALIDA', sw: esp ? ['lat0', 'res', 'delta'] : ['lat0', 'delta'], swDer: 1, swCol: 1, cols: [['mix', 'out']] }
      ];
    },
    build(ctx, host, dev) {
      const p = {};
      DEVICES.eqres.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p[d.k] = v === v ? v : d.d; });
      const node = nuevoWorklet(ctx, 'eqres-proc', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit', processorOptions: { p }
      });
      const h = {
        in: node, out: node, node, scIn: node, vis: null,
        set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); }
      };
      node.port.onmessage = e => { const v = e.data; if (v && v.length === 4 + 3 * ER_VIS) h.vis = v; };
      return h;
    }
  },

  comp: { cat: 'din',
    resumen: 'Compresor de tres modelos, con cadena lateral',
    resumenEn: 'Three-model compressor with sidechain',
    n: 'Compress', custom: 1, sc: 1,
    /* FET y ÓPTICO a ×4 retrasan SOBRE4_LAT; LIMPIO, nada. Cambiar de MODELO
       mueve la latencia y la PDC la sigue deslizándose (`latK`). */
    lat: p => compLatencia(p),
    latTope: () => SOBRE4_LAT,
    latK: ['model'],
    p: [
      /* EL MODELO y lo que vale para los tres —la mezcla en paralelo, el paso
         alto del disparo y ESCUCHAR—, sin sección. Cambiar de modelo cambia
         qué mandos dibuja el panel, y por eso su `hook` repinta la cadena. */
      { k: 'model', n: 'Modelo', min: 0, max: 2, d: 0, step: 1, sw: ['LIMPIO', 'FET', 'ÓPTICO'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1 },
      { k: 'scHp', n: 'Paso alto', min: 20, max: 800, d: 20, u: ' Hz', log: 1 },
      { k: 'lis', n: 'Escuchar', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'EL DISPARO'] },
      /* `sec` es el modelo del que es cada mando: agrupa la tabla de la guía y
         va delante del nombre en el carril de automatización —«FET ·
         Ataque» no se confunde con «LIMPIO · Ataque»—. */
      { k: 'th', n: 'Umbral', min: -60, max: 0, d: -18, u: 'dB', sec: 'LIMPIO' },
      { k: 'ratio', n: 'Ratio', min: 1, max: 20, d: 4, u: ':1', sec: 'LIMPIO' },
      { k: 'atk', n: 'Ataque', min: 0.0005, max: 0.5, d: 0.01, u: 's', log: 1, sec: 'LIMPIO' },
      { k: 'rel', n: 'Release', min: 0.01, max: 2, d: 0.2, u: 's', log: 1, sec: 'LIMPIO' },
      { k: 'knee', n: 'Knee', min: 0, max: 40, d: 6, u: 'dB', sec: 'LIMPIO' },
      { k: 'mk', n: 'Makeup', min: -12, max: 24, d: 0, u: 'dB', sec: 'LIMPIO' },
      { k: 'det', n: 'Detector', min: 0, max: 1, d: 0, step: 1, sw: ['PICO', 'RMS'], sec: 'LIMPIO' },
      /* FET, `CompFet`: rangos y fábrica de sus NOTAS. La fábrica de los
         tiempos es la posición 4 del aparato, y el número del ataque es el que
         se MIDE en 4:1 (63 % de 10 dB de reducción). RATIO son sus cuatro
         botones, y TODOS los cuatro pulsados. */
      { k: 'fIn', n: 'Entrada', min: -24, max: 24, d: 0, u: 'dB', sec: 'FET' },
      { k: 'fOut', n: 'Salida', min: -24, max: 24, d: 0, u: 'dB', sec: 'FET' },
      { k: 'fAtk', n: 'Ataque', min: 20, max: 800, d: 128, u: ' µs', log: 1, sec: 'FET' },
      { k: 'fRel', n: 'Release', min: 50, max: 1100, d: 235, u: ' ms', log: 1, sec: 'FET' },
      { k: 'fRat', n: 'Ratio', min: 0, max: 4, d: 0, step: 1, sw: ['4', '8', '12', '20', 'TODOS'], sinApagado: 1, sec: 'FET' },
      /* ÓPTICO, `CompOptico`: sin umbral, ratio ni tiempos, que los pone la
         célula. Con REDUCCIÓN a 45 una mezcla a −18 dBFS RMS se comprime unos
         3,6 dB de media (sus NOTAS); con la GANANCIA a 0 no toca el nivel. */
      { k: 'oRed', n: 'Reducción', min: 0, max: 100, d: 45, sec: 'ÓPTICO' },
      { k: 'oGan', n: 'Ganancia', min: -12, max: 30, d: 0, u: 'dB', sec: 'ÓPTICO' },
      { k: 'oLim', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['COMPRIMIR', 'LIMITAR'], sinApagado: 1, sec: 'ÓPTICO' }],
    /* Dos entradas: la señal y la cadena lateral. El nodo nativo no admite
       disparo externo —la especificación no lo expone— así que el compresor
       pasa a ser propio. Los seis mandos de siempre conservan nombre, rango y
       valor por defecto, pero el DSP es otro: un proyecto antiguo se abre con
       sus ajustes intactos y suena parecido, no idéntico. */
    build(ctx, host, dev) {
      const node = nuevoWorklet(ctx, 'comp-proc', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit',
        // el modelo con el que nace: por el puerto llegaría tarde y se fundiría
        processorOptions: { model: dev && dev.params ? +dev.params.model || 0 : 0 }
      });
      const h = {
        in: node, out: node, node, gr: 0, lateral: 0,
        scIn: node,                      // el motor conecta la fuente a la entrada 1
        set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); }
      };
      node.port.onmessage = e => {
        if (!e.data) return;
        if (e.data.gr != null) h.gr = e.data.gr;
        if (e.data.sc != null) h.lateral = e.data.sc;
      };
      return h;
    }
  },
  limiter: { cat: 'din',
    resumen: 'Limitador de pared con anticipación',
    resumenEn: 'Brickwall limiter with look-ahead',
    n: 'Limitor', custom: 1,
    /* La línea del look-ahead. `latTope` es la del mando al fondo —con ella se
       dimensionan los retardos de compensación, para no tener que recrearlos
       al girarlo— y `latK` dice qué mandos la mueven: al tocarlos el motor
       recalcula la compensación sin reconstruir el grafo. */
    lat: (p, sr) => limMuestras(p.la, sr),
    latTope: sr => limMuestras(DEVICES.limiter.p.find(x => x.k === 'la').max, sr),
    latK: ['la'],
    p: [
      { k: 'ceil', n: 'Techo', min: -12, max: 0, d: -0.3, u: 'dB' },
      { k: 'gain', n: 'Ganancia entrada', min: 0, max: 24, d: 0, u: 'dB' },
      { k: 'la', n: 'Look-ahead', min: 0.2, max: 20, d: 5, u: ' ms' },
      { k: 'rel', n: 'Liberación', min: 5, max: 1000, d: 120, u: ' ms', log: 1 }],
    build(ctx) {
      const node = nuevoWorklet(ctx, 'lim-proc', WK_ESTEREO);
      const h = {
        in: node, out: node, node, gr: 0,
        /* El look-ahead retrasa la salida. Lo declara la FICHA (`lat`), no el
           asa: antes iba aquí en segundos y sin redondear, y sólo lo leía el
           máster. */
        set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); }
      };
      node.port.onmessage = e => { if (e.data && e.data.gr != null) h.gr = e.data.gr; };
      return h;
    }
  },
  /* ---- MAXIM ----
     El maximizador. El DSP, en el
     worklet (banner MAXIM); aquí la ficha, el panel y lo que sube del hilo de
     audio: la reducción para el visor y, con APRENDER, el Umbral nuevo
     (`mxAprendido`). La latencia la pone el MODO (`maximLatencia`, la misma
     cuenta que el worklet), y `latK` deja que la PDC se deslice al cambiarlo.
     Los mandos nacen en `processorOptions`: el primer bloque ya sale con el
     modo y el techo guardados, no con los de fábrica. */
  maxim: { cat: 'din',
    resumen: 'Maximizador con pico real y Aprender',
    resumenEn: 'Maximiser with true peak and Learn',
    n: 'Maxim',
    lat: (p, sr) => maximLatencia(p.modo, sr || 48000),
    latTope: sr => maximLatencia(3, sr || 48000),
    latK: ['modo'],
    p: [
      { k: 'thr', n: 'Umbral', min: -30, max: 0, d: 0, u: 'dB', format: v => (+v).toFixed(1) + 'dB', sec: 'MAXIMIZAR' },
      { k: 'car', n: 'Carácter', min: 0, max: 10, d: 5, sec: 'MAXIMIZAR', format: v => (+v).toFixed(1) },
      { k: 'modo', n: 'Modo', min: 0, max: 3, d: 1, step: 1, sw: ['LL', 'I', 'II', 'MULTI'], sinApagado: 1, sec: 'MAXIMIZAR' },
      { k: 'est', n: 'Estilo', min: 0, max: 3, d: 1, step: 1, sw: ['BOMBEO', 'EQUILIBRADO', 'NÍTIDO', 'RECORTE'], sinApagado: 1, sec: 'MAXIMIZAR' },
      { k: 'ceil', n: 'Techo', min: -12, max: 0, d: -0.3, u: 'dB', format: v => (+v).toFixed(1) + 'dB', sec: 'SALIDA' },
      { k: 'tp', n: 'Detector', min: 0, max: 1, d: 1, step: 1, sw: ['MUESTRA', 'PICO REAL'], sinApagado: 1, sec: 'SALIDA' },
      { k: 'apr', n: 'Aprender', min: 0, max: 1, d: 0, step: 1, sw: ['APRENDER', 'APRENDIENDO'], noauto: 1, sec: 'SALIDA' },
      { k: 'obj', n: 'Objetivo', min: -24, max: -5, d: -14, step: 0.5, u: 'LUFS', format: v => (+v).toFixed(1) + 'LUFS', sec: 'SALIDA' },
      { k: 'enf', n: 'Énfasis', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'TRANSITORIOS' },
      { k: 'indT', n: 'Independencia de transitorios', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'TRANSITORIOS' },
      { k: 'indS', n: 'Independencia de sostenido', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'TRANSITORIOS' },
      { k: 'clip', n: 'Recorte suave', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'COLOR' },
      { k: 'up', n: 'Ascendente', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'COLOR' }
    ],
    /* El visor AL LADO de los dos mandos de MAXIMIZAR (`lado`), y los
       conmutadores en las barras de arriba: TRANSITORIOS y COLOR reservan el
       hueco con la barra escondida y sus mandos arrancan a la misma altura. */
    layout: () => [
      { t: 'MAXIMIZAR', sw: ['modo', 'est'], visor: { lado: 1, w: 200, h: 124 }, cols: [['thr', 'car']] },
      { t: 'SALIDA', sw: ['tp', 'apr'], cols: [['ceil', 'obj']] },
      { t: 'TRANSITORIOS', cols: [['enf'], [['indT', 'Indep. trans.'], ['indS', 'Indep. sost.']]] },
      { t: 'COLOR', cols: [['clip', 'up']] }
    ],
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.maxim.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      const h = buildWorkletEstereo(ctx, 'maxim-proc', null, { p: p0 });
      const nodo = h.node;
      /* Lo que se pinta: la reducción de cada mensaje —uno cada 1024
         muestras, unos 21 ms— en un anillo de MX_HIST, el pico de salida
         con un segundo de retención y la sonoridad a corto plazo. */
      h.hist = new Float32Array(MX_HIST); h.ih = 0; h.gr = 0; h.pico = 0; h.picoT = 0; h.st = -Infinity;
      nodo.port.onmessage = e => {
        const v = e.data;
        if (!v || v.length !== 6) return;
        h.hist[h.ih] = v[0]; h.ih = (h.ih + 1) % MX_HIST; h.gr = v[0]; h.st = v[3];
        const ahora = performance.now();
        if (v[2] >= h.pico || ahora - h.picoT > 1000) { h.pico = v[2]; h.picoT = ahora; }
        /* Un render no es la mano de nadie: lo que aprenda ahí se queda en
           su worklet y no toca el proyecto. */
        if ((v[4] === v[4] || v[5] > 0.5) && dev && !esFueraDeLinea(ctx)) mxAprendido(dev, v[4], v[5] > 0.5);
      };
      return h;
    }
  },

  /* ---- OTTER ----
     Compresión hacia arriba y hacia abajo en tres bandas: el DSP, en el
     worklet (banner OTTER); el visor, en OTTER · el visor. Sin latencia: todo
     es IIR. Los mandos nacen en `processorOptions`, como los de Maxim, y lo
     que sube es el nivel de cada banda para el visor. Las ganancias de banda,
     hasta ±30 dB porque es el tope del original (kMinGain, kMaxGain). */
  otter: { cat: 'din',
    resumen: 'Compresión hacia arriba y hacia abajo en tres bandas',
    resumenEn: 'Upward and downward compression in three bands',
    n: 'OTTer', p: otrParams(),
    layout: () => [
      { t: 'COMPRESIÓN', cols: [['prof', 'arr', 'aba'], ['mix', 'atk', 'rel']] },
      { t: 'BANDAS', cols: [['c1'], ['c2']], propio: (d, ap) => otrVisor(d, ap) },
      { t: 'GRAVES', cols: [[['ua1', 'Umbral alto'], ['ub1', 'Umbral bajo'], ['g1', 'Ganancia']]] },
      { t: 'MEDIOS', cols: [[['ua2', 'Umbral alto'], ['ub2', 'Umbral bajo'], ['g2', 'Ganancia']]] },
      { t: 'AGUDOS', cols: [[['ua3', 'Umbral alto'], ['ub3', 'Umbral bajo'], ['g3', 'Ganancia']]] },
      { t: 'SALIDA', cols: [['ent', 'out']] }
    ],
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.otter.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      const h = buildWorkletEstereo(ctx, 'otter-proc', null, { p: p0 });
      h.niv = new Float64Array(6).fill(-200);
      h.node.port.onmessage = e => { const v = e.data; if (v && v.length === 6) h.niv = v; };
      return h;
    }
  },
  /* ---- DEESS ----
     El desesador: el DSP, en el worklet (banner DEESS); el visor —la curva de
     la clave y la reducción—, en `VISORES.deess`. Sin latencia. */
  deess: { cat: 'din',
    resumen: 'Desesador de banda ancha o partida',
    resumenEn: 'Wideband or split de-esser',
    n: 'Deess',
    p: [
      { k: 'det', n: 'Detector', min: 0, max: 1, d: 0, step: 1, sw: ['RMS', 'PICO'], sinApagado: 1, sec: 'DETECTOR' },
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['ANCHO', 'PARTIDO'], sinApagado: 1, sec: 'DETECTOR' },
      { k: 'thr', n: 'Umbral', min: -60, max: 0, d: -18, u: 'dB', sec: 'DETECTOR' },
      { k: 'ratio', n: 'Ratio', min: 1, max: 20, d: 3, u: ':1', log: 1, sec: 'DETECTOR' },
      { k: 'lax', n: 'Holgura', min: 1, max: 100, d: 15, step: 1, sec: 'DETECTOR' },
      { k: 'mk', n: 'Ganancia', min: 0, max: 36, d: 0, u: 'dB', sec: 'DETECTOR' },
      { k: 'f1', n: 'División', min: 1000, max: 18000, d: 6000, u: ' Hz', log: 1, sec: 'CLAVE' },
      { k: 'g1', n: 'Nivel de la división', corto: 'Nivel', min: -24, max: 24, d: 0, u: 'dB', bipolar: 1, sec: 'CLAVE' },
      { k: 'f2', n: 'Pico', min: 1000, max: 18000, d: 4500, u: ' Hz', log: 1, sec: 'CLAVE' },
      { k: 'g2', n: 'Nivel del pico', corto: 'Nivel', min: -24, max: 24, d: 12, u: 'dB', bipolar: 1, sec: 'CLAVE' },
      { k: 'q2', n: 'Q del pico', corto: 'Q', min: 0.1, max: 20, d: 1, log: 1, sec: 'CLAVE' },
      { k: 'lis', n: 'Escuchar', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'LA CLAVE'], noauto: 1, sec: 'CLAVE' }
    ],
    layout: () => [
      { t: 'DETECTOR', sw: ['det', 'modo'], visor: { lado: 1, w: 200, h: 124 }, cols: [['thr', 'ratio'], ['lax', 'mk']] },
      { t: 'CLAVE', sw: ['lis'], cols: [[['f1', 'División'], ['g1', 'Nivel']], [['f2', 'Pico'], ['g2', 'Nivel']], [['q2', 'Q']]] }
    ],
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.deess.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      const h = buildWorkletEstereo(ctx, 'deess-proc', null, { p: p0 });
      /* La reducción de los últimos cuatro segundos, para el visor, y el pico
         de la clave con un segundo de retención. */
      h.hist = new Float32Array(DSS_HIST); h.ih = 0; h.gr = 0; h.kp = -200; h.kpT = 0;
      h.node.port.onmessage = e => {
        const v = e.data; if (!v || v.length !== 2) return;
        h.hist[h.ih] = v[0]; h.ih = (h.ih + 1) % DSS_HIST; h.gr = v[0];
        const ahora = performance.now();
        if (v[1] >= h.kp || ahora - h.kpT > 1000) { h.kp = v[1]; h.kpT = ahora; }
      };
      return h;
    }
  },
  /* ---- TRANSIT ----
     El modelador de transitorios por banda: el DSP, en el worklet (banner
     TRANSIT). La ANTICIPACIÓN es la latencia (`transitLatencia`, la misma
     cuenta que el worklet) y es lo único que la mueve: `latK`, y la PDC se
     desliza. Lo que sube es la ganancia más alta y la más baja de cada 256
     muestras, para el visor. */
  transit: { cat: 'din',
    resumen: 'Modelador de transitorios por banda',
    resumenEn: 'Band transient shaper',
    n: 'Transit',
    lat: (p, sr) => transitLatencia(p.ant, sr || 48000),
    latTope: sr => transitLatencia(TRN_ANT_MAX, sr || 48000),
    latK: ['ant'],
    p: [
      { k: 'atq', n: 'Ataque', min: -100, max: 100, d: 0, step: 1, u: ' %', bipolar: 1, sec: 'TRANSITORIOS' },
      { k: 'tatq', n: 'Tiempo de ataque', corto: 'Tiempo', min: 1, max: 500, d: 30, u: ' ms', log: 1, sec: 'TRANSITORIOS' },
      { k: 'sos', n: 'Sostenido', min: -100, max: 100, d: 0, step: 1, u: ' %', bipolar: 1, sec: 'TRANSITORIOS' },
      { k: 'tsos', n: 'Tiempo de sostenido', corto: 'Tiempo', min: 1, max: 5000, d: 300, u: ' ms', log: 1, sec: 'TRANSITORIOS' },
      { k: 'usos', n: 'Umbral de sostenido', corto: 'Umbral', min: -60, max: 0, d: 0, u: 'dB', sec: 'TRANSITORIOS' },
      { k: 'desde', n: 'Desde', min: 20, max: 20000, d: 20, u: ' Hz', log: 1, sec: 'BANDA' },
      { k: 'hasta', n: 'Hasta', min: 20, max: 20000, d: 20000, u: ' Hz', log: 1, sec: 'BANDA' },
      { k: 'lis', n: 'Escuchar', min: 0, max: 1, d: 0, step: 1, sw: ['NO', 'LA BANDA'], noauto: 1, sec: 'BANDA' },
      { k: 'ant', n: 'Anticipación', min: 0, max: TRN_ANT_MAX, d: 0, u: ' ms', sec: 'SALIDA', format: v => (+v).toFixed(2) + ' ms' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, step: 1, u: ' %', sec: 'SALIDA' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: 'dB', sec: 'SALIDA' }
    ],
    layout: () => [
      { t: 'TRANSITORIOS', visor: { lado: 1, w: 200, h: 124 }, cols: [['atq', ['tatq', 'Tiempo']], ['sos', ['tsos', 'Tiempo']], [['usos', 'Umbral']]] },
      { t: 'BANDA', sw: ['lis'], cols: [['desde', 'hasta']] },
      { t: 'SALIDA', cols: [['ant'], ['mix', 'out']] }
    ],
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.transit.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      const h = buildWorkletEstereo(ctx, 'transit-proc', null, { p: p0 });
      h.hist = new Float32Array(TRN_HIST * 2); h.ih = 0;
      h.node.port.onmessage = e => {
        const v = e.data; if (!v || v.length !== 2) return;
        h.hist[2 * h.ih] = v[0]; h.hist[2 * h.ih + 1] = v[1]; h.ih = (h.ih + 1) % TRN_HIST;
      };
      return h;
    }
  },
  sat: { cat: 'dist',
    resumen: 'Saturador de cuatro curvas',
    resumenEn: 'Four-curve saturator',
    n: 'Saturn',
    /* La del WaveShaper sobremuestreado, que es del NAVEGADOR: se mide al
       arrancar (`medirLatWS`). En Chromium, 192 muestras. */
    lat: (p, sr) => latWS(sr),
    p: [
      { k: 'kind', n: 'Curva', opts: ['soft', 'tape', 'hard', 'fold'], d: 'tape' },
      { k: 'drive', n: 'Drive', min: 0, max: 1, d: 0.25 },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: 'dB' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1 }],
    build(ctx) {
      const i = ctx.createGain(), ws = ctx.createWaveShaper(), dry = ctx.createGain(),
        wet = ctx.createGain(), o = ctx.createGain();
      ws.oversample = SAT_OS;
      /* LA VÍA SECA VA CON EL RETRASO DEL WAVESHAPER. El sobremuestreo nativo
         retrasa la vía húmeda —192 muestras en Chromium, 4 ms— y la seca iba
         a tiempo: con la Mezcla por debajo de 1 salía un filtro de peine con
         muescas cada 250 Hz. Medido, y ahora compensado con la cifra medida. */
      const ret = ctx.createDelay(1);
      ret.delayTime.value = latWS(ctx.sampleRate) / ctx.sampleRate;
      i.connect(ws).connect(wet).connect(o); i.connect(ret).connect(dry).connect(o);
      let kind = 'tape', drive = .25;
      const up = () => ws.curve = curveFor(kind, drive);
      up();
      return {
        in: i, out: o, set(k, v) {
          if (k === 'kind') { kind = v; up(); } if (k === 'drive') { drive = v; up(); }
          if (k === 'out') o.gain.value = dbToGain(v);
          if (k === 'mix') { wet.gain.value = v; dry.gain.value = 1 - v; }
        }
      };
    }
  },
  delay: { cat: 'eco',
    resumen: 'Delay con filtro y ping-pong',
    resumenEn: 'Delay with filter and ping-pong',
    n: 'Dalai', p: [
      { k: 'sync', n: 'Sincronizar', opts: ['off', 'on'], d: 'on' },
      { k: 'div', n: 'División', opts: ['1/4', '1/8', '1/8.', '1/8T', '1/16', '1/16.', '1/2'], d: '1/8' },
      { k: 'ms', n: 'Tiempo libre', min: 5, max: 2000, d: 300, u: 'ms', log: 1 },
      {
        k: 'pp', n: 'Ping pong', opts: ['off', 'on'], d: 'off',
        h: 'Las repeticiones alternan de lado: la primera a la izquierda, la siguiente a la derecha, cada una un intervalo después. La entrada se suma a mono, como en cualquier ping pong clásico.'
      },
      { k: 'amp', n: 'Amplitud', min: 0, max: 1, d: 1, h: 'Cuánto se abren los rebotes. A 0 el ping pong suena centrado.' },
      { k: 'fb', n: 'Feedback', min: 0, max: 0.95, d: 0.4 },
      /* «Brillo» y no «Tono»: es un paso bajo dentro del lazo, no una altura,
         y en inglés «Tono» se traducía como Pitch, que es justo lo que NO es.
         Lo vio Lord Labsubs. La clave sigue siendo `tone`. */
      { k: 'tone', n: 'Brillo', min: 200, max: 18000, d: 6000, u: 'Hz', log: 1 },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.3 },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx, host) {
      const i = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain(), o = ctx.createGain();
      const sal = nodoSalida(ctx); o.connect(sal.g);

      /* --- camino normal: una sola línea de retardo --- */
      const enM = ctx.createGain(), d = ctx.createDelay(4), fb = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      i.connect(enM).connect(d); d.connect(f).connect(fb).connect(d); f.connect(wet);

      /* --- camino ping pong ---
         La entrada se suma a mono y entra sólo por la izquierda. De ahí:
           L en T  →  R en 2T  →  L en 3T  →  R en 4T…
         Cada salto pasa por un filtro y por una ganancia igual al feedback, así
         que cada repetición vale `fb` veces la anterior: exactamente la misma
         ley de decaimiento que el delay normal, sólo que alternando de lado.
         El bucle se cierra de la derecha a la izquierda; su ganancia de lazo es
         fb², que con fb máximo (0,95) sigue por debajo de 1 y no se dispara. */
      const enPP = ctx.createGain();
      enPP.channelCount = 1; enPP.channelCountMode = 'explicit'; enPP.channelInterpretation = 'speakers';
      const dL = ctx.createDelay(4), dR = ctx.createDelay(4);
      const fL = ctx.createBiquadFilter(), fR = ctx.createBiquadFilter();
      fL.type = 'lowpass'; fR.type = 'lowpass';
      const gLR = ctx.createGain(), gRL = ctx.createGain();     // los dos valen fb
      const pL = ctx.createStereoPanner(), pR = ctx.createStereoPanner();
      pL.pan.value = -1; pR.pan.value = 1;
      i.connect(enPP).connect(dL);
      dL.connect(fL); fL.connect(pL).connect(wet); fL.connect(gLR).connect(dR);
      dR.connect(fR); fR.connect(pR).connect(wet); fR.connect(gRL).connect(dL);

      i.connect(dry).connect(o); wet.connect(o);

      /* Los dos caminos quedan siempre cableados y se conmuta la ganancia de
         ENTRADA de cada uno: así el que se apaga se vacía solo en vez de cortar
         de golpe una cola que estaba sonando. */
      const st = { sync: 'on', div: '1/8', ms: 300, pp: 'off', amp: 1, fb: 0.4 };
      enM.gain.value = 1; enPP.gain.value = 0;
      const DIV = { '1/2': 2, '1/4': 1, '1/8': .5, '1/8.': .75, '1/8T': 1 / 3, '1/16': .25, '1/16.': .375 };
      const up = () => {
        const bpm = host && host.bpm ? host.bpm() : 120;
        const t = clamp(st.sync === 'on' ? DIV[st.div] * 60 / bpm : st.ms / 1000, 0.001, 4);
        d.delayTime.value = t; dL.delayTime.value = t; dR.delayTime.value = t;
      };
      const modo = () => {
        const on = st.pp === 'on';
        const t = ctx.currentTime, CRUCE = 0.02;
        /* Se cancela lo pendiente y se ancla el valor actual antes de la rampa.
           Con setTargetAtTime a secas, dos conmutaciones en el mismo instante
           —que es justo lo que ocurre al cargar los valores por defecto y luego
           aplicar el del proyecto— se pisaban y el camino viejo se quedaba
           abierto: sonaba el delay normal creyendo tener el ping pong puesto. */
        const poner = (g, v) => {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(v, t + CRUCE);
        };
        poner(enM, on ? 0 : 1);
        poner(enPP, on ? 1 : 0);
      };
      return {
        in: i, out: sal.g, retune: up, set(k, v) {
          if (k === 'out') sal.poner(v);
          if (k === 'sync' || k === 'div' || k === 'ms') { st[k] = v; up(); }
          if (k === 'pp') { st.pp = v; modo(); }
          if (k === 'amp') { st.amp = v; pL.pan.value = -v; pR.pan.value = v; }
          if (k === 'fb') { st.fb = v; fb.gain.value = v; gLR.gain.value = v; gRL.gain.value = v; }
          if (k === 'tone') { f.frequency.value = v; fL.frequency.value = v; fR.frequency.value = v; }
          if (k === 'mix') { wet.gain.value = v; dry.gain.value = 1 - v; }
        }
      };
    }
  },
  reverb: { cat: 'rev',
    resumen: 'Reverb de convolución',
    resumenEn: 'Convolution reverb',
    n: 'Revolution', p: [
      { k: 'size', n: 'Tamaño', min: 0.1, max: 8, d: 2.2, u: 's' },
      { k: 'decay', n: 'Caída', min: 0.5, max: 8, d: 2.5 },
      { k: 'pre', n: 'Pre-delay', min: 0, max: 0.2, d: 0.02, u: 's' },
      { k: 'tone', n: 'Brillo', min: 0.02, max: 1, d: 0.35 },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.3 },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx, host, dev) {
      const i = ctx.createGain(), wet = ctx.createGain(),
        dry = ctx.createGain(), o = ctx.createGain();
      const sal = nodoSalida(ctx); o.connect(sal.g);
      /* EL NIVEL NO DEPENDE DEL LARGO (11-oct-2026). El ConvolverNode viene con
         `normalize` puesto: divide la IR por su POTENCIA MEDIA, o sea que la
         deja con la misma potencia por muestra sea cual sea su largo, y la
         energía de la cola —lo que se oye como nivel— crece con las muestras
         que tiene. Medido: con Tamaño 8 s la cola salía 5,5 dB por encima de
         la de fábrica (2,2 s) y con 0,5 s, 6,6 dB por debajo; la Caída, en
         cambio, no movía nada, porque la normalización también se come la
         forma. Por eso aquí se compensa por las muestras de la IR —Tamaño más
         pre-delay—, referida a los valores de fábrica: ahí la ganancia es 1 y
         los proyectos no cambian. */
      /* SIN GLITCHES AL MOVER LOS MANDOS (13-dic-2026). Cambiar el `buffer` de
         un ConvolverNode que suena lo vacía de golpe: la cola de lo que ya
         había entrado desaparece y la nueva empieza de cero —medido en Chrome,
         10 ms de silencio exacto y 60 ms subiendo—, un clic en cada parada
         del mando («con Revival o CloudVerb no pasa», Lord Labsubs). Encima la
         compensación de nivel (`comp`) saltaba al instante y el IR nuevo
         llegaba después (en el motor nativo se prepara a pasos, CONV_PASOS).
         Ahora:
         · el nivel va DENTRO del IR (`normalize` apagado y la misma escala que
           pondría la normalización, `revEscala`), así que cambia con él;
         · en Chrome, en vivo, cada IR va en un convolver NUEVO: la entrada se
           le pasa en 20 ms y el de antes deja sonar su cola con la entrada
           cortada, como una sala en la que se apaga la fuente; al acabar la
           cola se desconecta. Reutilizar dos convolvers no valía: cambiarle el
           buffer a uno con la salida cerrada también dejaba huecos. Más de
           tres sonando (cambios muy seguidos): el más viejo se funde en 30 ms;
         · en el motor nativo lo hace el propio Convolver (`soltarCola`), que es
           el único que sabe cuándo está listo el IR nuevo;
         · exportando, uno solo, como siempre;
         · Mezcla se desliza (5 ms), como Salida. */
      const offline = typeof ctx.startRendering === 'function';
      const nativo = typeof ContextoNativo === 'function' && ctx instanceof ContextoNativo;
      const dos = !offline && !nativo;
      i.connect(dry).connect(o); wet.connect(o);
      /* Un convolver por IR: en Chrome, cambiarle el buffer a uno que suena
         (aunque sea con la salida cerrada) da huecos; uno nuevo no. */
      const conv = (ir, abierto) => {
        const cv = ctx.createConvolver(), ge = ctx.createGain(), gs = ctx.createGain();
        cv.normalize = false;
        if (nativo && cv._prop) cv._prop('soltarCola', true);
        cv.buffer = ir; ge.gain.value = abierto ? 1 : 0;
        i.connect(ge).connect(cv).connect(gs).connect(wet);
        return { cv, ge, gs, hasta: 0, tid: null };
      };
      const st = { size: 2.2, decay: 2.5, pre: 0.02, tone: 0.35 };
      const semilla = hashSemilla((dev && dev.id) || 'rev');
      /* Un OfflineAudioContext termina de renderizar en pocos milisegundos: el
         setTimeout de 40 ms no llegaba nunca y el convolver se renderizaba con
         buffer null, o sea reverb muda en la exportación. Offline se genera
         síncrono; en vivo se mantiene el rebote para no sintetizar segundos de
         audio en cada pointermove del mando. */
      const hacer = () => {
        const ir = makeIR(ctx, st.size, st.decay, st.pre, st.tone, semilla);
        const nRef = Math.max(1, Math.floor(ctx.sampleRate * 2.2)) + Math.floor(ctx.sampleRate * 0.02);
        const k = revEscala(ir) * Math.sqrt(nRef / ir.length);
        for (let c = 0; c < ir.numberOfChannels; c++) { const d = ir.getChannelData(c); for (let j = 0; j < d.length; j++) d[j] *= k; }
        return ir;
      };
      const vivos = [], FUNDE = 0.02;
      /* Se quita cuando el AUDIO ha pasado `hasta` (el reloj de la página no va a la par). */
      const retirar = v => {
        clearTimeout(v.tid);
        const mira = () => {
          if (ctx.currentTime < v.hasta) { v.tid = setTimeout(mira, Math.max(20, (v.hasta - ctx.currentTime) * 1000)); return; }
          const j = vivos.indexOf(v); if (j >= 0) vivos.splice(j, 1);
          try { i.disconnect(v.ge); } catch (e) { globalThis.calla?.(e) }
          try { v.gs.disconnect(); } catch (e) { globalThis.calla?.(e) }
        };
        v.tid = setTimeout(mira, Math.max(20, (v.hasta - ctx.currentTime) * 1000));
      };
      let uno = null;
      const gen = () => {
        const ir = hacer();
        if (!dos) { if (!uno) { uno = conv(ir, true); } else uno.cv.buffer = ir; return; }
        const A = vivos[vivos.length - 1], N = conv(ir, !A);
        if (!A) { vivos.push(N); return; }
        /* `t`, después de poner el buffer: en Chrome prepararlo lleva su rato */
        const t = ctx.currentTime + 0.01;
        N.ge.gain.setValueAtTime(0, t); N.ge.gain.linearRampToValueAtTime(1, t + FUNDE);
        A.ge.gain.cancelAndHoldAtTime(t); A.ge.gain.linearRampToValueAtTime(0, t + FUNDE);
        A.hasta = t + FUNDE + A.cv.buffer.duration + 0.05; retirar(A);
        vivos.push(N);
        /* más de tres a la vez (cambios muy seguidos): el más viejo se funde en 30 ms */
        const quedan = vivos.filter(v => !v.fuera);
        if (quedan.length > 3) {
          const v = quedan[0]; v.fuera = true;
          v.gs.gain.cancelAndHoldAtTime(t); v.gs.gain.linearRampToValueAtTime(0, t + 0.03);
          v.hasta = t + 0.04; retirar(v);
        }
      };
      let tid = null, arrancado = false, listo = false;
      Promise.resolve().then(() => { listo = true; });
      const up = () => {
        clearTimeout(tid);
        if (offline || !arrancado) { arrancado = true; gen(); return; }
        tid = setTimeout(gen, 40);
      };
      up();
      return {
        in: i, out: sal.g, set(k, v) {
          if (k === 'out') { sal.poner(v); return; }
          if (k in st) { st[k] = v; up(); }
          if (k === 'mix') {
            if (listo && !offline) { wet.gain.setTargetAtTime(v, ctx.currentTime, 0.005); dry.gain.setTargetAtTime(1 - v, ctx.currentTime, 0.005); }
            else { wet.gain.value = v; dry.gain.value = 1 - v; }
          }
        }
      };
    }
  },
  chorus: { cat: 'mod',
    resumen: 'Coro de dos voces',
    resumenEn: 'Two-voice chorus',
    n: 'Chorus', p: [
      { k: 'rate', n: 'Frecuencia', min: 0.05, max: 8, d: 0.6, u: 'Hz', log: 1 },
      { k: 'depth', n: 'Profundidad', min: 0, max: 0.02, d: 0.005, u: 's' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.4 },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx) {
      const i = ctx.createGain(), o = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain();
      const sal = nodoSalida(ctx); o.connect(sal.g);
      i.connect(dry).connect(o); wet.connect(o);
      /* Dos problemas: el mismo LFO alimentaba los dos delayTime, así que las
         dos voces se movían EN FASE y el «estéreo» era sólo el paneo fijo; y con
         profundidad por encima de 0,012 el LFO empujaba el retardo por debajo de
         cero durante medio ciclo, donde el nodo lo recorta y la modulación deja
         de ser una sinusoide. Ahora hay un LFO por voz, desfasados 90°, y el
         retardo base se mantiene siempre por encima de la profundidad. */
      const BASE = [0.014, 0.021];      // retardos centrales de las dos voces
      const ds = [], amps = [], lfos = [];
      for (let n = 0; n < 2; n++) {
        const d = ctx.createDelay(0.1), pn = ctx.createStereoPanner();
        d.delayTime.value = BASE[n]; pn.pan.value = n ? 0.7 : -0.7;
        i.connect(d).connect(pn).connect(wet);
        const lf = ctx.createOscillator(), am = ctx.createGain();
        lf.type = 'sine'; lf.frequency.value = 0.6;
        // la segunda voz arranca un cuarto de ciclo por detrás: es lo que hace
        // que el par se mueva en direcciones distintas y suene ancho
        if (n) lf.detune.value = 0;
        lf.connect(am).connect(d.delayTime); lf.start(ctx.currentTime + (n ? 0.25 / 0.6 : 0));
        ds.push(d); amps.push(am); lfos.push(lf);
      }
      const ponProf = v => {
        // la excursión no puede pasar del retardo base menos un margen, o el
        // delayTime se iría a negativo y el nodo lo recortaría
        for (let n = 0; n < 2; n++) {
          const tope = Math.max(0, BASE[n] - 0.002);
          amps[n].gain.value = Math.min(v, tope);
        }
      };
      ponProf(0.005);
      return {
        in: i, out: sal.g, set(k, v) {
          if (k === 'out') sal.poner(v);
          if (k === 'rate') lfos.forEach(l => l.frequency.value = v);
          if (k === 'depth') ponProf(v);
          if (k === 'mix') { wet.gain.value = v; dry.gain.value = 1 - v * 0.4; }
        }
      };
    }
  },
  util: { cat: 'util',
    resumen: 'Ganancia, anchura estéreo, fase y rumble',
    resumenEn: 'Gain, stereo width, phase and rumble',
    n: 'Util', p: [
      { k: 'gain', n: 'Ganancia', min: -24, max: 24, d: 0, u: 'dB' },
      /* La ANCHURA se lee de −1 —mono— a +1 —el lado al doble— con el 0, el
         original, en reposo; lo pidió Lord Labsubs el 1-oct-2026. Por dentro
         el motor sigue multiplicando el lado por 0…2: `anch + 1`. La clave
         cambió de `width` a `anch` al cambiar lo que significa el número, para
         que un proyecto de antes se reconozca y no se lea mal: un 1 de antes
         era el original y ahora sería el doble (`utilAnchuraAntigua`). */
      { k: 'anch', n: 'Anchura', min: -1, max: 1, d: 0,
        format: v => Math.abs(v) < 0.005 ? '0' : (v > 0 ? '+' : '') + (+v).toFixed(2) },
      /* El CRUCE de la anchura. En OFF la anchura mueve toda la señal, como
         siempre; con una frecuencia, CERRAR estrecha sólo lo que queda por
         debajo —los graves hacia mono— y ABRIR ensancha sólo lo que queda por
         encima. Lo eligió así Lord Labsubs. */
      { k: 'wf', n: 'Cruce', min: 20, max: 20000, d: 20, u: 'Hz', log: 1, off: 21 },
      /* El RUMBLE: un paso alto delante de todo lo demás, para quitar lo que
         hay por debajo de lo que suena —golpes en el pie del micrófono, el
         aire acondicionado, la continua de un aparato—. Nace en OFF, como el
         CRUCE: un Util de antes suena igual. Lo pidió Lord Labsubs el
         12-oct-2026. La PENDIENTE es Butterworth de 2, 4 u 8 polos. */
      { k: 'rmb', n: 'Rumble', min: 10, max: 200, d: 10, u: 'Hz', log: 1, off: 10.5 },
      { k: 'rpd', n: 'Pendiente', min: 0, max: 2, d: 1, step: 1, sw: ['12 dB', '24 dB', '48 dB'] },
      { k: 'inv', n: 'Invertir fase', opts: ['no', 'sí'], d: 'no' }],
    build(ctx) {
      const i = ctx.createGain(), o = ctx.createGain();
      const sp = ctx.createChannelSplitter(2), mg = ctx.createChannelMerger(2);
      const midL = ctx.createGain(), midR = ctx.createGain(), sideL = ctx.createGain(), sideR = ctx.createGain();
      sp.connect(midL, 0); sp.connect(midR, 1);
      sp.connect(sideL, 0); sp.connect(sideR, 1);
      midL.gain.value = .5; midR.gain.value = .5; sideL.gain.value = .5; sideR.gain.value = -.5;
      const M = ctx.createGain(), S = ctx.createGain();
      midL.connect(M); midR.connect(M); sideL.connect(S); sideR.connect(S);
      /* EL RUMBLE va delante del reparto en medio y lado, detrás de la fase.
         Tres cadenas de paso alto Butterworth —una sección para 12 dB por
         octava, dos para 24 y cuatro para 48, cada una con el Q de su par de
         polos (`UTIL_RMB_Q`)— en paralelo con el camino directo, y una
         ganancia en cada una: suena la que toca y las demás a cero. Así la
         pendiente se cambia con un fundido, sin reconstruir nada, y en OFF el
         camino directo suma con ceros: lo de siempre, muestra a muestra.
         Cuatro biquads nativos de más no se notan.
         La frecuencia se mueve en las siete secciones a la vez —también en las
         que no suenan—, para que cambiar de pendiente no arranque de otra. */
      const qDb = q => 20 * Math.log10(q);
      const rDir = ctx.createGain(), rSum = ctx.createGain();
      i.connect(rDir).connect(rSum); rSum.connect(sp);
      const rCad = UTIL_RMB_Q.map(qs => {
        const fs = qs.map(q => { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.Q.value = qDb(q); f.frequency.value = 10; return f; });
        const gs = ctx.createGain(); gs.gain.value = 0;
        let x = i; fs.forEach(f => { x.connect(f); x = f; }); x.connect(gs).connect(rSum);
        return { fs, gs };
      });
      const rFiltros = rCad.flatMap(c => c.fs);
      let rOn = false, rP = 1;
      /* LA ANCHURA POR FRECUENCIA. El lado se parte en dos con un
         Linkwitz-Riley de 24 dB/oct —dos Butterworth de segundo orden en
         serie, bajo y alto— y cada mitad lleva su ganancia: `gLo` la de
         abajo y `gHi` la de arriba. Cerrar (anchura < 1) baja sólo `gLo`;
         abrir (> 1) sube sólo `gHi`. Las dos mitades de un Linkwitz-Riley
         suman un pasatodo de segundo orden con Q 0,707 —plano, sólo gira la
         fase alrededor del cruce—, así que el medio pasa por ESE pasatodo y
         con la anchura en 1 la imagen y el timbre quedan como estaban.
         Con el cruce en OFF el medio y el lado van directos, sin filtros:
         lo de siempre, muestra a muestra. El cambio de camino se funde. */
      const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const bq = (tipo, q) => { const f = ctx.createBiquadFilter(); f.type = tipo; f.Q.value = q; f.frequency.value = 200; return f; };
      // en paso bajo y en paso alto el Q del navegador va en dB: −3,01 dB es el Butterworth
      const QDB = 20 * Math.log10(Math.SQRT1_2);
      const lp1 = bq('lowpass', QDB), lp2 = bq('lowpass', QDB), hp1 = bq('highpass', QDB), hp2 = bq('highpass', QDB);
      const ap = bq('allpass', Math.SQRT1_2), filtros = [lp1, lp2, hp1, hp2, ap];
      const mA = g(1), mB = g(0), sA = g(1), sBl = g(0), sBh = g(0), gLo = g(1), gHi = g(1);
      const Mt = g(1), St = g(1);
      M.connect(mA).connect(Mt); M.connect(ap).connect(mB).connect(Mt);
      S.connect(sA).connect(gLo); S.connect(lp1).connect(lp2).connect(sBl).connect(gLo);
      S.connect(hp1).connect(hp2).connect(sBh).connect(gHi);
      gLo.connect(St); gHi.connect(St);
      const oL = ctx.createGain(), oR = ctx.createGain(), sN = ctx.createGain();
      Mt.connect(oL); Mt.connect(oR); St.connect(oL); sN.gain.value = -1; St.connect(sN).connect(oR);
      oL.connect(mg, 0, 0); oR.connect(mg, 0, 1); mg.connect(o);
      let w = 1, parte = false, listo = false;
      // lo que construye el motor al montar la cadena se pone YA; después, fundido
      Promise.resolve().then(() => { listo = true; });
      const lo = v => parte ? Math.min(v, 1) : v, hi = v => parte ? Math.max(v, 1) : v;
      const pon = (p, v) => {
        if (!listo) { p.value = v; return; }
        const t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.005);
      };
      return {
        in: i, out: o,
        param(k) {
          // los dB se convierten en cada paso de la rampa: una recta en dB no
          // es una recta en ganancia, y lo que suena tiene que seguir la línea
          if (k === 'gain') return { p: o.gain, f: dbToGain };
          // dos ganancias con una sola anchura: la de abajo y, en `extra`, la de arriba
          if (k === 'anch') return { p: gLo.gain, f: v => lo(+v + 1), extra: { p: gHi.gain, f: v => hi(+v + 1) } };
          return null;
        },
        set(k, v) {
          if (k === 'gain') o.gain.value = dbToGain(v);
          if (k === 'anch') { w = +v + 1; gLo.gain.value = lo(w); gHi.gain.value = hi(w); }
          if (k === 'wf') {
            const nuevo = +v > 21, t = ctx.currentTime;
            // entrar desde OFF pone el cruce de golpe —ese camino estaba callado—; moverlo, en un deslizamiento
            filtros.forEach(f => { f.frequency.cancelScheduledValues(t);
              if (nuevo && parte && listo) f.frequency.setTargetAtTime(+v, t, 0.01);
              else if (nuevo) f.frequency.setValueAtTime(+v, t); });
            if (nuevo !== parte) {
              parte = nuevo;
              [mA, sA].forEach(n => pon(n.gain, parte ? 0 : 1));
              [mB, sBl, sBh].forEach(n => pon(n.gain, parte ? 1 : 0));
              pon(gLo.gain, lo(w)); pon(gHi.gain, hi(w));
            }
          }
          if (k === 'rmb') {
            const on = +v > 10.5, t = ctx.currentTime;
            // como el CRUCE: entrar desde OFF pone el corte de golpe —esas
            // cadenas estaban calladas—; moverlo, en un deslizamiento de 10 ms
            rFiltros.forEach(f => { f.frequency.cancelScheduledValues(t);
              if (on && rOn && listo) f.frequency.setTargetAtTime(+v, t, 0.01);
              else if (on) f.frequency.setValueAtTime(+v, t); });
            if (on !== rOn) {
              rOn = on;
              pon(rDir.gain, rOn ? 0 : 1);
              rCad.forEach((c, j) => pon(c.gs.gain, rOn && j === rP ? 1 : 0));
            }
          }
          if (k === 'rpd') {
            rP = clamp(Math.round(+v), 0, 2);
            if (rOn) rCad.forEach((c, j) => pon(c.gs.gain, j === rP ? 1 : 0));
          }
          if (k === 'inv') i.gain.value = v === 'sí' ? -1 : 1;
        }
      };
    }
  },

  /* ==========================================================================
     TUNING · el afinador
     El detector está en el worklet (banner TUNING); la lectura —nota, cents,
     hercios— y el visor, en el banner TUNING · el visor. Ningún mando cambia
     lo que suena salvo SILENCIAR, y ninguno se automatiza: son para afinar,
     no para sonar. Sin latencia. Lo pidió Lord Labsubs para Utilidad.
     El panel: el visor, grande, y al lado la REFERENCIA con los cuatro
     conmutadores en columna, colgados de su fila.
     ========================================================================== */
  tuning: { cat: 'util',
    resumen: 'Afinador: aguja, estrobo o curva',
    resumenEn: 'Tuner: needle, strobe or curve',
    n: 'Tuning',
    p: [
      { k: 'ref', n: 'Referencia', min: 415, max: 466, d: 440, step: 1, u: ' Hz', noauto: 1 },
      { k: 'modo', n: 'Rango', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'GRAVE'], sinApagado: 1, noauto: 1 },
      { k: 'notas', n: 'Notas', min: 0, max: 1, d: 0, step: 1, sw: ['CROMÁTICA', 'ESCALA'], sinApagado: 1, noauto: 1 },
      { k: 'vista', n: 'Vista', min: 0, max: 2, d: 0, step: 1, sw: ['AGUJA', 'ESTROBO', 'CURVA'], sinApagado: 1, noauto: 1 },
      { k: 'mute', n: 'Silenciar', min: 0, max: 1, d: 0, step: 1, sw: ['SILENCIAR', 'SILENCIAR'], noauto: 1 }
    ],
    layout: [
      { t: 'AFINADOR', visor: { w: TUN_W, h: TUN_H, dib: 'tuning' } },
      { t: 'AJUSTES', cols: [['ref']], sw: ['modo', 'notas', 'vista', 'mute'], swDer: 1, swCol: 1 }
    ],
    build(ctx, host, dev) {
      const p0 = dev && dev.params ? { modo: +dev.params.modo || 0, mute: +dev.params.mute || 0 } : {};
      const h = buildWorkletEstereo(ctx, 'tuning-proc', null, { p: p0 });
      h.hist = new Float32Array(TUN_HIST).fill(NaN); h.ih = 0; h.lf = NaN; h.tUlt = 0; h.niv = -120;
      const mandar = h.set;
      h.set = (k, v) => { if (k === 'modo' || k === 'mute') mandar(k, v); };
      h.node.port.onmessage = e => { const v = e.data; if (v && v.length === 3) tunLlega(h, v); };
      return h;
    }
  },

  /* ==========================================================================
     ALIGN · el alineador
     El DSP en el worklet (banner ALIGN); APRENDER, la lectura y el visor en
     el banner ALIGN · aprender y el visor. La latencia es la de RANGO
     (`alnLatencia`), fija mientras no se toque RANGO, y la PDC la sigue al
     cambiarlo (`latK`). Ningún mando se automatiza: es para colocar una pista,
     no para moverla mientras suena.
     El RETARDO recorre lo que permite RANGO —de 0 a 100 ms en SÓLO RETRASAR,
     ±5, ±20 o ±100 en los otros—: `defs` le cambia el recorrido al dibujarlo,
     y el `hook` de RANGO lo recorta y repinta.
     ========================================================================== */
  align: { cat: 'util',
    resumen: 'Mueve una pista en el tiempo y la alinea con otra',
    resumenEn: 'Moves a track in time and lines it up with another',
    n: 'Align', sc: 1,
    lat: (p, sr) => alnLatencia(p.rango, sr),
    latTope: sr => alnLatencia(3, sr),
    latK: ['rango'],
    p: [
      { k: 'ret', n: 'Retardo', min: -100, max: 100, d: 0, u: ' ms', noauto: 1, format: v => alnMs(v) },
      { k: 'fino', n: 'Fino', min: -0.5, max: 0.5, d: 0, u: ' ms', noauto: 1, format: v => alnMs(v) },
      { k: 'rango', n: 'Rango', min: 0, max: 3, d: 0, step: 1, sw: ['SÓLO RETRASAR', '±5 ms', '±20 ms', '±100 ms'], sinApagado: 1, noauto: 1,
        hook(dev) {
          const [lo, hi] = alnRecorrido(dev.params.rango), v = clamp(+dev.params.ret || 0, lo, hi);
          if (v !== +dev.params.ret) { dev.params.ret = v; const h = manejadorDe(dev); if (h) h.set('ret', v); }
          if (typeof renderChain === 'function') setTimeout(renderChain, 0);
        } },
      { k: 'pol', n: 'Polaridad', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'INVERTIDA'], noauto: 1 },
      { k: 'lr', n: 'Entre canales', min: -1, max: 1, d: 0, u: ' ms', noauto: 1, format: v => alnMs(v) }
    ],
    defs: (dev, ds) => ds.map(d => {
      if (d.k !== 'ret') return d;
      const [lo, hi] = alnRecorrido(dev.params.rango);
      return Object.assign({}, d, { min: lo, max: hi, bipolar: lo < 0 });
    }),
    layout: dev => [
      { t: 'ALINEAR', cols: [['ret'], ['fino']], tag: d => alnLectura(d), tagAbajo: 1 },
      { t: 'APRENDER', fuente: 'Referencia', vacia: 'NINGUNA', interna: 'Sin referencia',
        propio: (d, ap) => alnBoton(d, ap), visor: { w: 236, h: 82, dib: 'align' } },
      { t: 'AJUSTES', cols: [['lr']], sw: ['rango', 'pol'], swDer: 1, swCol: 1 }
    ],
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) ['ret', 'fino', 'rango', 'pol', 'lr'].forEach(k => { p[k] = +dev.params[k] || 0; });
      const node = nuevoWorklet(ctx, 'align-proc', {
        numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit', processorOptions: { p }
      });
      const h = {
        in: node, out: node, node, scIn: node, gcc: null, apr: null,
        set(k, v) { node.port.postMessage({ t: 'p', k, v: +v }); }
      };
      node.port.onmessage = e => { const v = e.data; if (v && v.length === 486) alnLlega(h, v); };
      return h;
    }
  },

  /* ==========================================================================
     EXTINSERT · el inserto de hardware
     El DSP en el worklet (banner EXTINSERT); la ruta, MEDIR, GRABAR VUELTA y
     el visor, en el banner EXTINSERT · la ruta, medir y grabar la vuelta. La
     latencia es la ida y vuelta medida más el AJUSTE (`extLatencia`); la PDC
     la sigue al moverla (`latK`) y, si se pasa de lo que dan de sí sus
     retardos, el grafo se rehace (`extLatCambia`).
     La ruta vive en mandos ocultos que no se automatizan: la SALIDA —el
     primer canal y si es un par—, la ENTRADA —la interfaz, el canal y si es un
     par; −1 es ninguna—, lo medido (`lms`) y la vuelta grabada —el búfer y
     dónde empieza y acaba, en pulsos—. ENVÍO, VUELTA y MEZCLA sí se
     automatizan; POLARIDAD, AJUSTE y MODO no: son de montar, no de tocar.
     ========================================================================== */
  extinsert: { cat: 'util',
    resumen: 'Mete un aparato externo en la cadena, por la interfaz',
    resumenEn: 'Puts an outboard unit in the chain, through the interface',
    n: 'ExtInsert',
    lat: (p, sr) => extLatencia(p.lms, p.aj, sr),
    latK: ['lms', 'aj'],
    p: [
      { k: 'env', n: 'Envío', min: -24, max: 12, d: 0, u: ' dB' },
      { k: 'vue', n: 'Vuelta', min: -24, max: 24, d: 0, u: ' dB' },
      { k: 'mez', n: 'Mezcla', min: 0, max: 100, d: 100, u: '%' },
      { k: 'fase', n: 'Polaridad', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'INVERTIDA'], noauto: 1 },
      { k: 'aj', n: 'Ajuste', min: -100, max: 100, d: 0, step: 1, noauto: 1, bipolar: 1, format: v => extMuestras(v),
        hook(dev) { extLatCambia(dev); } },
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'GRABADA'], sinApagado: 1, noauto: 1 },
      { k: 'sal', n: 'Salida', min: 0, max: 64, d: 0, step: 1, hidden: 1, noauto: 1 },
      { k: 'salSt', n: 'Salida estéreo', min: 0, max: 1, d: 0, step: 1, hidden: 1, noauto: 1 },
      { k: 'ent', n: 'Interfaz de entrada', d: '', hidden: 1, noauto: 1 },
      { k: 'entCh', n: 'Entrada', min: -1, max: 63, d: -1, step: 1, hidden: 1, noauto: 1 },
      { k: 'entSt', n: 'Entrada estéreo', min: 0, max: 1, d: 0, step: 1, hidden: 1, noauto: 1 },
      { k: 'lms', n: 'Ida y vuelta', min: 0, max: 1000, d: 0, u: ' ms', hidden: 1, noauto: 1 },
      { k: 'grab', n: 'Vuelta grabada', d: '', hidden: 1, noauto: 1 },
      { k: 'grabB', n: 'Desde', min: 0, max: 1e6, d: 0, hidden: 1, noauto: 1 },
      { k: 'grabE', n: 'Hasta', min: 0, max: 1e6, d: 0, hidden: 1, noauto: 1 }
    ],
    layout: [
      { t: 'RUTA', propio: d => extRuta(d), visor: { w: 172, h: 58, dib: 'extinsert' } },
      { t: 'NIVELES', cols: [['env', 'vue'], ['mez']], sw: ['fase'], swDer: 1 },
      { t: 'LATENCIA', cols: [['aj']], tag: d => extLectura(d), tagAbajo: 1, propio: d => extPanelMedir(d) },
      { t: 'VUELTA GRABADA', sw: ['modo'], swDer: 1, propio: d => extPanelVuelta(d) }
    ],
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) EXT_NUM.forEach(k => { if (dev.params[k] != null && isFinite(+dev.params[k])) p[k] = +dev.params[k]; });
      p.apag = dev && dev.on === false ? 1 : 0;
      const node = nuevoWorklet(ctx, 'extinsert-proc', {
        numberOfInputs: 2, numberOfOutputs: 2, outputChannelCount: [2, 2],
        channelCount: 2, channelCountMode: 'explicit', processorOptions: { p }
      });
      const h = {
        in: node, out: node, node, ruta: null, med: null, cargado: false, _cola: false, _clave: null,
        niv: { e: 0, v: 0, prog: -1, med: 0, t: 0 },
        lat0: dev ? latDev(dev, ctx.sampleRate) : 0
      };
      const tab = () => host && host.tab;
      /* El dispositivo, por el asa: deshacer lo cambia por otro objeto con el
         mismo id (ver `refrescarParams`) y la clausura se quedaría con el de
         antes. */
      const D = () => h._dev || dev;
      /* La vuelta grabada, al worklet, cuando está en GRABADA y el búfer
         existe; si no existe todavía —el proyecto acaba de abrirse y los
         audios se están leyendo—, se vuelve a intentar con cada ancla. */
      h.cargar = () => {
        const dv = D(), quiere = !!(dv && +dv.params.modo > 0.5 && dv.params.grab);
        const b = quiere && typeof BUFFERS !== 'undefined' ? clipDiscoInst(BUFFERS.get(dv.params.grab), dv.params.grab) : null;
        /* La misma grabación que ya tiene no se vuelve a copiar: deshacer
           vuelca todos los mandos y serían megas por nada. */
        const clave = b ? dv.params.grab : '';
        if (h.cargado && clave === h._clave) return;
        h._clave = clave;
        h.cargado = !quiere || !!b;
        if (!b) { node.port.postMessage({ t: 'rec', L: null }); return; }
        const L = b.getChannelData(0).slice(), R = b.numberOfChannels > 1 ? b.getChannelData(1).slice() : null;
        node.port.postMessage({ t: 'rec', L, R, sr: b.sampleRate, s0: tempoB2S(+dv.params.grabB || 0, tab()) },
          R ? [L.buffer, R.buffer] : [L.buffer]);
      };
      h.set = (k, v) => {
        if (k === 'modo' || k === 'grab' || k === 'grabB') {
          if (!h._cola) { h._cola = true; Promise.resolve().then(() => { h._cola = false; h.cargar(); }); }
        }
        if (EXT_NUM.indexOf(k) >= 0) node.port.postMessage({ t: 'p', k, v: +v || 0 });
      };
      /* Apagado no envía: lo llama `setDeviceOn`. */
      h.alEncender = on => node.port.postMessage({ t: 'p', k: 'apag', v: on ? 0 : 1 });
      h.transporte = a => {
        const Pp = (host && host.P) || P, Lp = Pp && Pp.loop;
        const act = !!(Lp && Lp.on && Lp.b > Lp.a && ((host && host.startBeat) || 0) < Lp.b);
        node.port.postMessage({ t: 'tr', s: tempoB2S(a.b, tab()), ct: a.t, on: a.on ? 1 : 0,
          la: act ? tempoB2S(Lp.a, tab()) : null, lb: act ? tempoB2S(Lp.b, tab()) : null,
          s0: D() && D().params.grab ? tempoB2S(+D().params.grabB || 0, tab()) : null });
        if (!h.cargado) h.cargar();
      };
      node.port.onmessage = e => extLlega(h, e.data);
      return h;
    }
  },

  /* ==========================================================================
     PLUGIN · un efecto VST3, AU o CLAP (DAWning para Mac, fase 5)
     Uno para todos los plugins: lo que hace que sea uno u otro son sus mandos
     ocultos —el formato, la ruta, su id, el nombre y el fabricante—, que pone
     el navegador al soltarlo (`plNuevoDev`). Su ESTADO (base64, el del
     propio plugin) viaja con el proyecto y lo actualiza el ayudante cuando
     cambia con la ventana abierta y al cerrarla; su LATENCIA, la que declara
     el plugin, en muestras a la frecuencia del motor (`latm`, `latsr`): la
     PDC la sigue (`latK`). Lo de cada momento —cargando, listo, la ventana—
     vive en `PL_VIVO` por el id del dispositivo, para que sobreviva a las
     reconstrucciones (el ayudante también sobrevive: ver PLUGINS).
     Con Chrome deja pasar el sonido: necesita el motor nativo.
     ========================================================================== */
  plugin: { cat: 'plug', fam: 'plug', sc: 1,      // `sc`: su entrada lateral, si la tiene (`scp`, fase 5c)
    resumen: 'Un efecto VST3, AU o CLAP instalado (DAWning para Mac)',
    resumenEn: 'An installed VST3, AU or CLAP effect (DAWning for Mac)',
    n: 'Plugin',
    /* (10-dic-2026) La medida a ESA frecuencia, si un motor la ha dicho
       (`PL_LAT_SR`); si no, la de la frecuencia en que se midió, a escala.
       La escala no vale para todos: el Weiss DS1-MK3 retrasa 13524 muestras
       a 96 kHz y 8097 a 48 kHz, no 6762. */
    lat: (p, sr, d) => { const m = d && PL_LAT_SR.get(d.id); if (m && m.has(sr)) return m.get(sr); return +p.latsr > 0 ? Math.round((+p.latm || 0) * sr / +p.latsr) : (+p.latm || 0); },
    latK: ['latm'],
    p: [
      { k: 'f', n: 'Formato', d: '', hidden: 1, noauto: 1 },
      { k: 'r', n: 'Ruta', d: '', hidden: 1, noauto: 1 },
      { k: 'u', n: 'Identificador', d: '', hidden: 1, noauto: 1 },
      { k: 'pn', n: 'Nombre', d: '', hidden: 1, noauto: 1 },
      { k: 'pv', n: 'Fabricante', d: '', hidden: 1, noauto: 1 },
      { k: 'est', n: 'Estado', d: '', hidden: 1, noauto: 1 },
      { k: 'latm', n: 'Latencia', min: 0, max: 1e6, d: 0, hidden: 1, noauto: 1 },
      { k: 'latsr', n: 'Frecuencia de la latencia', min: 0, max: 1e6, d: 0, hidden: 1, noauto: 1 },
      /* Los canales de su entrada lateral (0: no tiene), como los dice al cargar. */
      { k: 'scp', n: 'Entrada lateral', min: 0, max: 64, d: 0, hidden: 1, noauto: 1 },
      /* LAS RANURAS (ver plRanuras): dieciséis mandos para parámetros del
         plugin, con carril sólo los puestos (`siDev`). */
      ...Array.from({ length: 16 }, (_, j) => ({ k: 'ra' + (j + 1), n: 'Ranura ' + (j + 1), min: 0, max: 1, d: 0,
        format: v => Math.round(v * 100) + ' %', siDev: dev => !!plRanuras(dev)[j] }))
    ],
    layout: dev => plLayout(dev),
    build(ctx, host, dev) { return plConstruir(ctx, host, dev, false); }
  },

  /* ==========================================================================
     AUDIO PAN
     Un paneo estático ya lo tiene cada canal, así que un efecto que sólo
     repitiera eso no valdría para nada. Lo que aporta es lo que el canal NO
     puede hacer:
       · ponerse en cualquier punto de la cadena, antes o después de otro efecto;
       · moverse solo, con un LFO sincronizado al tempo o libre;
       · dos modos de reparto —PANEO, que coloca la señal, y BALANCE, que sube
         un lado y baja el otro sin mover nada de sitio—, que es la distinción
         que confunde a media internet y que aquí se puede oír de una a otra;
       · y su propia regla de panorama, independiente de la del proyecto.
     ========================================================================== */
  /* ==========================================================================
     GONIOMETER
     El vectorscopio de toda la vida: L contra R girado 45°, de modo que lo
     mono cae en una línea VERTICAL y lo que está fuera de fase se tumba en
     horizontal. Es la herramienta con la que se ve —no se deduce— si un
     estéreo va a sobrevivir a una suma a mono. No toca la señal.
     Lleva además el correlómetro: +1 mono perfecto, 0 sin relación,
     −1 en oposición de fase, que es el número que hay que vigilar.
     ========================================================================== */
  rta: {
    resumen: 'Espectro en tiempo real por bandas',
    resumenEn: 'Real-time spectrum in bands',
    /* Se llamó RTA hasta que entró en la familia de los analizadores. La
       clave sigue siendo `rta`: es la que guardan los proyectos. */
    n: 'Spektra', custom: 1, fam: 'ana',
    p: [
      { k: 'res', n: 'Resolución', min: 0, max: 2, d: 1, step: 1, sw: ['1/1 OCTAVA', '1/3 OCTAVA', '1/6 OCTAVA'] },
      { k: 'tilt', n: 'Inclinación', min: 0, max: 2, d: 0, step: 1, sw: ['PLANA', '+3 dB/OCT', '+4,5 dB/OCT'] },
      { k: 'canal', n: 'Canal', min: 0, max: 2, d: 0, step: 1, sw: ['L + R', 'IZQUIERDO', 'DERECHO'] },
      { k: 'techo', n: 'Techo', min: -40, max: 12, d: -30, step: 1, u: ' dB' },
      { k: 'rango', n: 'Rango', min: 24, max: 96, d: 60, step: 1, u: ' dB' },
      { k: 'caida', n: 'Caída', min: 3, max: 60, d: 16, u: ' dB/s' },
      { k: 'pico', n: 'Retención', min: 0, max: 3, d: 2, step: 1, sw: ['NO', '1 s', '3 s', 'INFINITA'] },
      { k: 'freeze', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'] }],
    build(ctx) {
      /* Observa sin tocar, como el osciloscopio y el goniometro: la senal pasa
         por una ganancia de paso y de ahi se reparte a dos analizadores.

         fftSize 16384 son 2,9 Hz de resolucion a 48 kHz y 341 ms de ventana.
         Es una eleccion, no un valor por defecto: un RTA se juzga por como
         separa las bandas graves, y a 8192 la banda de 25 Hz —que mide 5,8 Hz
         de ancho— no llega ni a un bin. Lo que se paga es respuesta temporal,
         que aqui no importa porque la balistica la ponemos nosotros mas
         adelante y de todos modos suaviza mas que la ventana.

         smoothingTimeConstant a 0 a proposito: el suavizado del navegador es
         un filtro exponencial simetrico —sube tan despacio como baja— y eso en
         un medidor esconde los picos, que es justo lo que hay que ver. */
      const g = ctx.createGain();
      const sp = ctx.createChannelSplitter(2);
      const anL = ctx.createAnalyser(), anR = ctx.createAnalyser();
      anL.fftSize = 16384; anR.fftSize = 16384;
      anL.smoothingTimeConstant = 0; anR.smoothingTimeConstant = 0;
      anL.minDecibels = -140; anR.minDecibels = -140;
      try { g.connect(sp); sp.connect(anL, 0); sp.connect(anR, 1); } catch (e) { globalThis.calla?.(e) }
      return {
        in: g, out: g, anL, anR,
        espL: new Float32Array(anL.frequencyBinCount),
        espR: new Float32Array(anR.frequencyBinCount),
        set() { }
      };
    }
  },

  /* Lectura del modulador: la velocidad efectiva y, sobre todo, si ha cruzado a
     rango de audio, que es donde el tremolo se vuelve modulacion en anillo. Es
     el dato que decide como suena, y sincronizado al tempo no se puede deducir
     mirando el mando. */
  ristle: { cat: 'dist',
    resumen: 'Inspirado en el Gristleizer de Throbbing Gristle',
    resumenEn: 'Inspired by Throbbing Gristle\'s Gristleizer',
    n: 'Gristleler', custom: 1,
    lat: () => SOBRE8_LAT,             // la curva a ×8; con el drive a cero, la misma línea
    layout: [
      /* Sin rótulos de texto (11-nov-2026, Lord Labsubs): la velocidad ya la dice
         su mando, y con el rótulo encima los mandos del MODULADOR caían más
         abajo que los de las otras secciones. Los dos de CARÁCTER, en columna. */
      { t: 'MODULADOR', sw: ['forma', 'sync'],
        rows: [['rate', 'shape'], ['depth', 'div']] },
      { t: 'DESTINO', sw: ['dest'], rows: [['freq']] },
      { t: 'CARÁCTER', rows: [['drive'], ['bias']] },
      { t: 'SALIDA', rows: [['mix', 'nivel']] }],
    p: [
      { k: 'forma', n: 'Onda', min: 0, max: 3, d: 1, step: 1, sw: ['SENO', 'TRIÁNGULO', 'SIERRA', 'CUADRADA'] },
      { k: 'shape', n: 'Shape', min: 0, max: 1, d: 0.5 },
      { k: 'rate', n: 'Frecuencia', min: 0.02, max: 140, d: 5, u: ' Hz', log: 1 },
      { k: 'sync', n: 'Sincronía', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'] },
      { k: 'div', n: 'División', min: 0, max: 9, d: 2, step: 1, sw: ['1/1', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '2 comp.', '4 comp.', '8 comp.'] },
      { k: 'depth', n: 'Profundidad', min: 0, max: 1, d: 0 },
      { k: 'dest', n: 'Destino', min: 0, max: 2, d: 0, step: 1, sw: ['VCA', 'FILTRO', 'LOS DOS'] },
      { k: 'freq', n: 'Frecuencia', min: 60, max: 8000, d: 900, u: ' Hz', log: 1 },
      { k: 'drive', n: 'Drive', min: 0, max: 1, d: 0 },
      { k: 'bias', n: 'Bias', min: -1, max: 1, d: 0 },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1 },
      { k: 'nivel', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB' }],
    build(ctx, host) { return buildWorkletEstereo(ctx, 'ristle-proc', host); }
  },

  gonio: {
    resumen: 'Vectorscopio y correlómetro',
    resumenEn: 'Vectorscope and correlation meter',
    /* Se llamó Goniometer. La clave sigue siendo `gonio`, por lo mismo. */
    n: 'VScope', custom: 1, fam: 'ana',
    p: [
      { k: 'gain', n: 'Amplitud', min: 0.1, max: 16, d: 1, log: 1, u: '×' },
      { k: 'persist', n: 'Persistencia', min: 0, max: 0.95, d: 0.5 },
      { k: 'puntos', n: 'Puntos', min: 256, max: 8192, d: 2048, step: 1, log: 1 },
      { k: 'estilo', n: 'Trazo', min: 0, max: 1, d: 0, step: 1, sw: ['PUNTOS', 'LÍNEA'] },
      { k: 'freeze', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'] }],
    build(ctx) {
      // observa sin tocar: la señal pasa por una ganancia de paso
      const g = ctx.createGain();
      const sp = ctx.createChannelSplitter(2);
      const anL = ctx.createAnalyser(), anR = ctx.createAnalyser();
      anL.fftSize = 16384; anR.fftSize = 16384;
      anL.smoothingTimeConstant = 0; anR.smoothingTimeConstant = 0;
      try { g.connect(sp); sp.connect(anL, 0); sp.connect(anR, 1); } catch (e) { globalThis.calla?.(e) }
      return {
        in: g, out: g, anL, anR,
        bufL: new Float32Array(anL.fftSize), bufR: new Float32Array(anR.fftSize),
        set() { }
      };
    }
  },

  /* LoudIX · el medidor de sonoridad. No toca la señal: la ganancia de paso
     es la entrada y la salida, y el worklet cuelga de ella sin salidas, como el
     de los medidores de pico. La medida la lleva `LufsMedidor` (ver arriba). */
  lufs: {
    resumen: 'Sonoridad en LUFS y pico real',
    resumenEn: 'LUFS loudness and true peak',
    n: 'LoudIX', custom: 1, fam: 'ana',
    p: [
      { k: 'obj', n: 'Objetivo', min: 0, max: LUFS_OBJ.length - 1, d: 0, step: 1,
        sw: LUFS_OBJ.map(o => o[0] + ' ' + String(o[1]).replace('-', '−')) }],
    build(ctx) {
      const g = ctx.createGain();
      const node = nuevoWorklet(ctx, 'lufs-proc',
        { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
      try { g.connect(node); } catch (e) { globalThis.calla?.(e) }
      const offline = esFueraDeLinea(ctx);
      let propio = null;
      const h = { in: g, out: g, node, set() { } };
      /* En vivo, el medidor del DISPOSITIVO —el que sobrevive a rebuild—; fuera
         de línea, uno propio que integra siempre. `_dev` lo pone el motor
         después de construir, y los mensajes llegan después. */
      h.medidor = () => !offline && h._dev ? lufsMedidor(h._dev) : (propio || (propio = new LufsMedidor(true)));
      node.port.onmessage = ev => {
        const d = ev.data; if (!d || d.length < 2) return;
        const m = h.medidor();
        m.bloque(d[0], d[1], offline ? true : m.on);
      };
      if (!offline) h.transporte = a => { if (h._dev) lufsMedidor(h._dev).transporte(!!a.on); };
      return h;
    }
  },

  apan: { cat: 'mod',
    resumen: 'Paneo automático',
    resumenEn: 'Auto-panner',
    n: 'AutoPan', p: [
      { k: 'pos', n: 'Posición', min: -1, max: 1, d: 0, sec: 'PAN' },
      /* BALANCE de fábrica, no PANEO. La regla en DAWning es que insertar un
         efecto y no tocar nada no cambie el sonido, y PANEO sí lo cambia con
         material asimétrico: suma a mono y reparte, así que una fuente que
         estaba sólo a la izquierda se va al centro. BALANCE en el centro es
         exactamente unidad —cos(π/4)·√2 = 1— y no toca nada. */
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 1, step: 1, sw: ['PANEO', 'BALANCE'], sec: 'PAN' },
      { k: 'ley', n: 'Regla', min: 0, max: 2, d: 0, step: 1, sw: ['0 dB', '−3 dB', '−6 dB'], sec: 'PAN' },
      { k: 'lfo', n: 'Auto-pan', min: 0, max: 1, d: 0, step: 1, sw: ['OFF', 'ON'], sec: 'LFO' },
      { k: 'forma', n: 'Forma', min: 0, max: 2, d: 0, step: 1, sw: ['SENO', 'TRIÁNGULO', 'CUADRADA'], sec: 'LFO' },
      { k: 'sync', n: 'Sincronizar', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'LFO' },
      /* 2, 4 y 8 compases (17-dic-2026, Lord Labsubs) van DETRÁS: la posición
         en la lista es lo que guardan proyectos, presets y carriles, y
         ponerlos delante cambiaría la división de todo lo guardado. */
      { k: 'div', n: 'División', min: 0, max: 9, d: 2, step: 1,
        sw: ['1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '2 comp.', '4 comp.', '8 comp.'], sec: 'LFO' },
      { k: 'rate', n: 'Frecuencia', min: 0.02, max: 20, d: 1, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'depth', n: 'Cantidad', min: 0, max: 1, d: 0.8, sec: 'LFO' },
      { k: 'fase', n: 'Fase', min: 0, max: 360, d: 0, u: '°', step: 1, sec: 'LFO' },
      /* DOPPLER (17-dic-2026, Lord Labsubs): la posición pasa a ser un sitio en
         una recta delante del oyente, y el tono, el nivel, el brillo y el lado
         salen del camino que recorre el sonido. El cálculo, en el worklet. */
      { k: 'doppler', n: 'Doppler', min: 0, max: 1, d: 0, step: 1, sw: ['OFF', 'ON'], sec: 'DOPPLER' },
      { k: 'dist', n: 'Distancia', min: 0.5, max: 50, d: 3, u: ' m', log: 1, sec: 'DOPPLER' },
      { k: 'tramo', n: 'Trayecto', min: 0.5, max: 200, d: 40, u: ' m', log: 1, sec: 'DOPPLER' },
      { k: 'aire', n: 'Aire', min: 0, max: 1, d: 0.5, sec: 'DOPPLER' }],
    /* `rows` es como se llaman las filas de mandos en este esquema; con `k`
       —que me inventé— la sección salía sin un solo mando y sólo lo cazó la
       prueba de doble clic, que echó en falta exactamente esos cuatro. */
    layout: [
      /* Los conmutadores en dos filas y los mandos en dos (11-nov-2026, Lord
         Labsubs): Frecuencia y Fase arriba, Cantidad debajo. */
      { t: 'PAN', sw: ['modo', 'ley'], swRejilla: 1, rows: [['pos']] },
      { t: 'LFO', sw: ['lfo', 'forma', 'sync', 'div'], swRejilla: 2, rows: [['rate', 'fase'], ['depth']] },
      /* `swAlto`: un solo conmutador junto a barras de dos filas; sin él, sus
         mandos arrancaban 25 px más arriba que los de PAN y LFO. */
      { t: 'DOPPLER', sw: ['doppler'], swAlto: 1, rows: [['dist', 'tramo'], ['aire']] }
    ],
    build(ctx, host) { return buildWorkletEstereo(ctx, 'apan-proc', host); }
  },

  /* ---- DESPHAS · el phaser ----
     Mandos del MF-103, con dos cosas que el original no puede y aquí salen
     gratis, dichas a propósito y contadas en la guía: la velocidad en UN solo
     mando de 0,01 a 250 Hz —el pedal necesita un conmutador Lo/Hi porque un
     potenciómetro no abarca 25.000:1— y la sincronía al tempo del proyecto. */
  desphas: { cat: 'mod',
    resumen: 'Phaser inspirado en el Moog MF-103',
    resumenEn: 'Phaser inspired by the Moog MF-103',
    n: 'Desphas',
    lat: () => SOBRE8_LAT,             // el drive de entrada, a ×8; el seco va con él
    p: [
      { k: 'stages', n: 'Etapas', min: 0, max: 1, d: 1, step: 1, sw: ['6', '12'], sinApagado: 1, sec: 'BARRIDO' },
      { k: 'sweep', n: 'Barrido', min: 0, max: 1, d: 0.35, sec: 'BARRIDO' },
      { k: 'res', n: 'Resonancia', min: 0, max: 1, d: 0.4, sec: 'BARRIDO' },
      { k: 'sync', n: 'Sincronizar', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'LFO' },
      { k: 'div', n: 'División', min: 0, max: 9, d: 2, step: 1, sw: ['1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '2 comp.', '4 comp.', '8 comp.'], sec: 'LFO' },
      { k: 'rate', n: 'Frecuencia', min: 0.01, max: 250, d: 0.5, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'amt', n: 'Cantidad', min: 0, max: 1, d: 0.6, sec: 'LFO' },
      { k: 'drive', n: 'Drive', min: 0, max: 1, d: 0.25, sec: 'SALIDA' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
      { k: 'out', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    layout: [
      { t: 'BARRIDO', sw: ['stages'], cols: [['sweep', 'res']] },
      { t: 'LFO', sw: ['sync', 'div'], cols: [['rate', 'amt']] },
      /* DOS columnas, a petición de Lord Labsubs, y con ello se cierra el
         pendiente que estaba anotado en `probar_paneles`: en una sola, tres
         mandos apilados pedían 241 px contra el techo de 234 de Raids. Drive
         va solo porque es la etapa, y Mezcla y Nivel juntos porque son la
         salida. Dos filas en vez de tres. */
      { t: 'SALIDA', cols: [['drive'], ['mix', 'out']] }
    ],
    build(ctx, host) { return buildWorkletEstereo(ctx, 'desphas-proc', host); }
  },

  /* ---- FLANGELICO · el flanger ----
     Los tres mandos del Deluxe Electric Mistress y su interruptor de matriz.
     Se le añaden MEZCLA, NIVEL y un ANCHO estéreo —el original es mono— y la
     sincronía al tempo, todo dicho en la guía. */
  flangelico: { cat: 'mod',
    resumen: 'Flanger inspirado en el Electric Mistress',
    resumenEn: 'Flanger inspired by the Electric Mistress',
    n: 'Flangelico', p: [
      { k: 'matrix', n: 'Matriz', min: 0, max: 1, d: 0, step: 1, sw: ['BARRIDO', 'MATRIZ'], sec: 'PEINE' },
      { k: 'range', n: 'Recorrido', min: 0, max: 1, d: 0.5, sec: 'PEINE' },
      { k: 'color', n: 'Color', min: 0, max: 1, d: 0.6, sec: 'PEINE' },
      { k: 'sync', n: 'Sincronizar', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'LFO' },
      { k: 'div', n: 'División', min: 0, max: 9, d: 2, step: 1, sw: ['1 comp.', '1/2', '1/4', '1/8', '1/8T', '1/16', '1/16T', '2 comp.', '4 comp.', '8 comp.'], sec: 'LFO' },
      { k: 'rate', n: 'Frecuencia', min: 0.02, max: 10, d: 0.35, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'ancho', n: 'Ancho', min: 0, max: 180, d: 0, u: '\u00b0', step: 1, sec: 'LFO' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
      { k: 'out', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    layout: [
      { t: 'PEINE', sw: ['matrix'], cols: [['range', 'color']] },
      { t: 'LFO', sw: ['sync', 'div'], cols: [['rate', 'ancho']] },
      { t: 'SALIDA', cols: [['mix', 'out']] }
    ],
    build(ctx, host) { return buildWorkletEstereo(ctx, 'flangelico-proc', host); }
  },

  /* ---- MYCRUSH · el reductor de bits y de muestreo ----
     El color del S950, que ya estaba dentro del motor de warping pero
     enterrado ahi: sacado a dispositivo, con drive y dither, y con el filtro
     de seis polos que lleva el aparato de verdad en vez del de dos que
     bastaba para colorear un clip. Los detalles, en el worklet y en la guia. */
  /* ============================ RIIIVERB ============================
     Reverb ALGORÍTMICA, al lado de la Revolution, que es de convolución. La
     diferencia no es de calidad sino de naturaleza: aquella convoluciona una
     cola ya generada —así que mover un mando la rehace entera— y ésta la
     produce dando vueltas, con lo cual sus mandos se pueden mover mientras
     suena y cada algoritmo es una topología distinta.
     Los seis nombres van en inglés y son los mismos en los dos idiomas, por lo
     mismo que los de la Revolution en su día: el conmutador genérico de `hPanel`
     pinta el rótulo de `sw` tal cual, sin pasar por el diccionario, así que un
     nombre traducible saldría en castellano dentro de un panel en inglés.
     ================================================================= */
  riiiverb: { cat: 'rev',
    resumen: 'Reverb algorítmica',
    resumenEn: 'Algorithmic reverb',
    n: 'Revival',
    /* Cada algoritmo enseña LO SUYO, que es lo que pidió Lord Labsubs y además
       la regla de la casa: un mando que no hace nada en el modo puesto no se
       enseña. Los tres de Dattorro tienen ancho de banda de entrada, difusión
       y modulación; las tres salas de Gardner no llevan modulación y sí un
       mando de reflexiones, que es el reparto de sus tomas; y la FDN tiene
       densidad, que es cuánto se separan sus ocho líneas entre sí. */
    layout: dev => {
      const a = Math.round(dev.params.alg) || 0;
      const fila3 = a <= 1 ? ['bw', 'diff', 'mod']
        : a === 5 ? ['diff', 'mod'] : ['diff', 'refl'];
      return [{
        /* Sin `tag`: el nombre del algoritmo lo dice ya el conmutador, y
           repetirlo debajo era decir dos veces lo mismo —y empujar la sección
           una línea—. Lo pidió Lord Labsubs. El título decía RIIIVERB desde
           antes del renombrado. */
        /* El conmutador COLGADO de la fila de mandos: encima, la sección pedía
           241 px y el presupuesto son 234. Se queda igual de a la vista. */
        t: 'REVIVAL', sw: ['alg'], swDer: 1,
        cols: [['size', 'decay', 'damp'], fila3, ['pre', 'mix']]
      }];
    },
    p: [
      { k: 'alg', n: 'Algoritmo', min: 0, max: 5, d: 0, step: 1, sw: RIII_ALGS,
        /* Decide QUÉ MANDOS se dibujan, así que repinta la cadena. Es la misma
           lección que costó dos rondas en Modulor y una en la Revolution. */
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'size', n: 'Tamaño', min: 0.25, max: 2, d: 1, u: '×' },
      /* La Caída va en SEGUNDOS y no en una cifra abstracta: cada algoritmo
         tiene su propio tiempo de vuelta —medio segundo el tanque de Dattorro,
         cuarenta milisegundos una línea de la FDN— así que una misma ganancia
         daba caídas de 2,3 a 5,9 segundos según el algoritmo. Ahora el mando
         dice lo que dura y cada uno calcula su ganancia. */
      { k: 'decay', n: 'Caída', min: 0.2, max: 12, d: 2.5, u: 's', log: 1 },
      { k: 'damp', n: 'Amortiguación', min: 0, max: 1, d: 0.35 },
      /* «Ancho de banda»: ni «Ancho», que ya era el ancho del LFO de
         Flangelico, en grados —declararlo otra vez como «Bandwidth» se lo
         pisaba—, ni «Banda», que desde el 3-oct-2026 es el conmutador de
         EQDyn (Band). */
      { k: 'bw', n: 'Ancho de banda', min: 0.1, max: 1, d: 0.8 },
      /* 0,80 y no 1: ver RV_DIF_MAX en el worklet, que es donde está contado
         el porqué. Este literal tiene que valer lo mismo que aquella constante
         —viven en `<script>` distintos— y `probar_riiiverb` lo comprueba. */
      { k: 'diff', n: 'Difusión', min: 0, max: 0.8, d: 0.7 },
      { k: 'mod', n: 'Modulación', min: 0, max: 1, d: 0.3 },
      { k: 'refl', n: 'Reflexiones', min: 0, max: 1, d: 0.5 },
      { k: 'pre', n: 'Pre-delay', min: 0, max: 0.2, d: 0.02, u: 's' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.3 }],
    build(ctx) { return buildWorkletEstereo(ctx, 'riiiverb-proc'); }
  },

  /* =========================================================================
     CLOUDVERB · las reverbs de Clouds y Beads
     El DSP está en el worklet, con su banner y su licencia. Lo que se decide
     aquí:
     · MANDOS SUELTOS, no el mando único del módulo: en Clouds y en Beads un
       solo mando mueve a la vez la mezcla, el tiempo y el tono con sus curvas;
       aquí cada cosa tiene el suyo y los de fábrica son los de ese mando a
       media carrera (`CV_FAB`).
     · LAS CIFRAS SON LAS DEL TANQUE: Tiempo es la realimentación del lazo
       —0,65 es 65 %—, Difusión el coeficiente de los paso-todos, y
       Amortiguación lo que le falta al paso bajo para estar abierto. No hay
       segundos: el mismo Tiempo dura distinto en los dos modelos, porque sus
       líneas miden distinto, y eso es parte de lo que se elige al elegir uno.
     · PRE-DELAY AL TEMPO pone un desplegable en el sitio del mando
       (`cvDivision`, por `propio`), como Brigadier.
     ======================================================================= */
  cloudverb: { cat: 'rev',
    resumen: 'Las reverbs de MI Clouds y Beads',
    resumenEn: 'The reverbs of MI Clouds and Beads',
    n: 'CloudVerb',
    layout: dev => {
      const sinc = +dev.params.psy > 0.5;
      return [
        { t: 'TANQUE', sw: ['mod'], cols: [['t', 'amo'], ['dif']] },
        sinc ? { t: 'PRE-DELAY', sw: ['psy'], propio: (d, ap) => cvDivision(d, ap) }
          : { t: 'PRE-DELAY', sw: ['psy'], cols: [['pre']] },
        { t: 'MODULACIÓN', cols: [['mpr', 'mfr']] },
        { t: 'SALIDA', sw: ['frz'], cols: [['mix', 'anc'], ['out']] }
      ];
    },
    p: [
      { k: 'mod', n: 'Modelo', min: 0, max: 1, d: 0, step: 1, sw: CV_MOD, sinApagado: 1, sec: 'TANQUE',
        hook(dev, v) { cvPonerModelo(dev, v); } },
      /* Hasta 0,99: a 1 el lazo no pierde nada, y eso es CONGELAR. */
      { k: 't', n: 'Tiempo', min: 0, max: 0.99, d: 0.65, format: cvPc, sec: 'TANQUE' },
      { k: 'amo', n: 'Amortiguación', min: 0, max: 0.95, d: 0.4, format: cvPc, sec: 'TANQUE' },
      /* Hasta 0,9: un paso-todo con el coeficiente en 1 deja de serlo. */
      { k: 'dif', n: 'Difusión', min: 0, max: 0.9, d: 0.7, format: cvPc, sec: 'TANQUE' },
      { k: 'pre', n: 'Pre-delay', min: 0, max: 0.25, d: 0, format: cvMs, sec: 'PRE-DELAY' },
      { k: 'psy', n: 'Sincronía', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'PRE-DELAY',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'pdv', n: 'División', min: 0, max: 7, d: 3, step: 1, sw: CV_DIVN, sec: 'PRE-DELAY' },
      { k: 'mpr', n: 'Profundidad', min: 0, max: 2, d: 1, format: cvPc, sec: 'MODULACIÓN' },
      { k: 'mfr', n: 'Frecuencia', min: 0.05, max: 5, d: 0.5, u: ' Hz', log: 1, sec: 'MODULACIÓN' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 0.26, format: cvPc, sec: 'SALIDA' },
      { k: 'anc', n: 'Ancho', min: 0, max: 2, d: 1, format: cvPc, sec: 'SALIDA' },
      { k: 'frz', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'], sec: 'SALIDA' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    /* Nace con sus mandos por las opciones del nodo, como Brigadier: el modelo
       y la mezcla del primer bloque son los suyos y no los de fábrica. */
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) p[k] = +dev.params[k];
      return buildWorkletEstereo(ctx, 'cloudverb-proc', host, { p });
    }
  },

  /* ---- MODALIC ----
     El resonador de Elements como efecto (banner MODALIC del worklet). La
     nota, la del mando o la de una pista MIDI, por el reparto de aTuna
     (`ATN_TIPOS`, `h.nota`). `lat`: la conversión a los 32 kHz del módulo y
     vuelta, fija (`modalicLatencia`). */
  modalic: { cat: 'rev',
    resumen: 'El resonador de MI Elements como efecto',
    resumenEn: 'The MI Elements resonator as an effect',
    n: 'Modalic',
    lat: (p, sr) => modalicLatencia(sr),
    layout: dev => {
      const mdl = Math.round(+dev.params.mdl) || 0, midi = +dev.params.modo > 0.5;
      return [
        { t: 'RESONADOR', sw: ['mdl'], cols: [[elmGeo(mdl), 'bri'], ['amo', 'pos']] },
        midi ? { t: 'NOTA', sw: ['modo'], propio: atnPanelNota, cols: [['fino']] }
          : { t: 'NOTA', sw: ['modo'], cols: [['nota', 'fino']] },
        { t: 'ENTRADA', sw: ['ent'], cols: [['gin']] },
        { t: 'ESPACIO', sw: ['frz'], cols: [['spc', 'uni']] },
        { t: 'SALIDA', cols: [['mix', 'out']] }
      ];
    },
    p: [
      { k: 'mdl', n: 'Modelo', min: 0, max: 2, d: 0, step: 1, sw: MDLC_MODELOS, sinApagado: 1, sec: 'RESONADOR',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'geo', n: 'Geometría', min: 0, max: 100, d: 20, format: elmPc, sec: 'RESONADOR' },
      { k: 'bri', n: 'Brillo', min: 0, max: 100, d: 50, format: elmPc, sec: 'RESONADOR' },
      { k: 'amo', n: 'Decaimiento', min: 0, max: 100, d: 25, format: elmPc, sec: 'RESONADOR' },
      { k: 'pos', n: 'Posición', min: 0, max: 100, d: 30, format: elmPc, sec: 'RESONADOR' },
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['MANDO', 'MIDI'], sinApagado: 1, sec: 'NOTA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'mtr', n: 'Pista MIDI', d: '', noauto: 1, sec: 'NOTA' },
      { k: 'nota', n: 'Nota', min: 12, max: 108, d: 48, step: 1, format: elmNota, sec: 'NOTA' },
      { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, u: ' ct', sec: 'NOTA' },
      { k: 'ent', n: 'Entrada', min: 0, max: 1, d: 0, step: 1, sw: ['GOLPE', 'SOPLO'], sinApagado: 1, sec: 'ENTRADA' },
      { k: 'gin', n: 'Ganancia', min: -24, max: 24, d: 0, u: ' dB', sec: 'ENTRADA' },
      { k: 'spc', n: 'Espacio', min: 0, max: 100, d: 50, format: elmPc, sec: 'ESPACIO' },
      { k: 'frz', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['EN VIVO', 'CONGELADO'], sec: 'ESPACIO' },
      { k: 'uni', n: 'Unidad', min: 0, max: 255, d: 0, step: 1, format: elmUnidad, sec: 'ESPACIO' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, format: elmPc, sec: 'SALIDA' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) if (k !== 'mtr') p[k] = +dev.params[k];
      const h = buildWorkletEstereo(ctx, 'modalic-proc', host, { p });
      const nodo = h.node, mandar = h.set;
      h.set = (k, v) => { if (k !== 'mtr') mandar(k, v); };
      /* Una nota de la pista MIDI elegida, en tiempo del contexto, corrida lo
         que tarda el audio en llegar aquí (`_pdcOff`), como en aTuna. */
      h.nota = (ton, toff, pp) => {
        const off = h._pdcOff || 0, sr = ctx.sampleRate;
        nodo.port.postMessage({ t: 'n', f: Math.round((ton + off) * sr), on: 1, p: pp });
        nodo.port.postMessage({ t: 'n', f: Math.round((toff + off) * sr), on: 0, p: pp });
      };
      h.transporte = a => { if (!a.on) nodo.port.postMessage({ t: 'limpia' }); };
      return h;
    }
  },



  mycrush: { cat: 'dist',
    resumen: 'Reductor de bits con el color del S950',
    resumenEn: 'Bitcrusher with the colour of the S950',
    n: 'MyCrush', p: [
      { k: 'qmode', n: 'Cuantizar', min: 0, max: 1, d: 0, step: 1, sw: ['REDONDEO', 'TRUNCADO'], sec: 'BITS' },
      { k: 'bits', n: 'Bits', min: 1, max: 16, d: 12, step: 1, sec: 'BITS' },
      { k: 'drive', n: 'Drive', min: -24, max: 24, d: 0, u: ' dB', sec: 'BITS' },
      { k: 'dither', n: 'Dither', min: 0, max: 1, d: 0, sec: 'BITS' },
      { k: 'track', n: 'Filtro', min: 0, max: 1, d: 1, step: 1, sw: ['LIBRE', 'AL MUESTREO'], sec: 'MUESTREO' },
      { k: 'srate', n: 'Muestreo', min: 500, max: 48000, d: 26040, u: ' Hz', log: 1, sec: 'MUESTREO' },
      { k: 'cut', n: 'Corte', min: 200, max: 20000, d: 12000, u: ' Hz', log: 1, sec: 'MUESTREO' },
      { k: 'res', n: 'Resonancia', min: 0, max: 1, d: 0.5, sec: 'MUESTREO' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
      { k: 'out', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    layout: [
      { t: 'BITS', sw: ['qmode'], swMini: 1, cols: [['bits', 'drive', 'dither']] },
      { t: 'MUESTREO', sw: ['track'], swMini: 1, cols: [['srate', 'cut', 'res']] },
      { t: 'SALIDA', cols: [['mix', 'out']] }
    ],
    build(ctx) { return buildWorkletEstereo(ctx, 'mycrush-proc'); }
  },

  /* ============================ WS01/W ============================
     El MOLDEADOR de Modulor, suelto y en estéreo. Los mismos cinco mandos con
     los que se montó en BouncingGrooves, y con los mismos rangos: Empuje y
     Sesgo en por ciento, como los lleva Modulor, así que las dos secciones se
     leen igual y un ajuste se copia de una a otra a ojo.
     EMPUJE y SESGO se declaran como AudioParams —`param()`— y no como mensajes
     al worklet: el gesto de este dispositivo es una envolvente o un LeFou
     apuntando a EMPUJE, y por esa vía las rampas salen exactas en vez de
     escalonarse a 200 Hz. La TABLA no: es una elección, y un AudioParam la
     interpolaría al cambiarla.
     ========================================================================= */
  ws01: { cat: 'dist',
    resumen: 'Moldeador de onda inspirado en el Korg 01/W',
    resumenEn: 'Waveshaper inspired by the Korg 01/W',
    n: 'Uranus', p: [
      { k: 'tab', n: 'Tabla', min: 0, max: 11, d: 0, step: 1, sw: WS_NOM, sec: 'MOLDEADOR' },
      { k: 'drive', n: 'Empuje', min: 0, max: 100, d: 55, u: ' %', sec: 'MOLDEADOR' },
      { k: 'bias', n: 'Sesgo', min: 0, max: 100, d: 50, u: ' %', sec: 'MOLDEADOR' },
      { k: 'out', n: 'Nivel', min: -24, max: 6, d: 0, u: ' dB', sec: 'SALIDA' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' }],
    layout: [
      { t: 'MOLDEADOR', sw: ['tab'], cols: [['drive', 'bias']] },
      { t: 'SALIDA', cols: [['out', 'mix']] }
    ],
    build(ctx) {
      const nodo = nuevoWorklet(ctx, 'ws01-proc', WK_ESTEREO);
      const pr = k => nodo.parameters.get(k);
      /* LOS MANDOS NO SALTAN. `AudioParam.value` pone el valor de golpe en el
         bloque siguiente, y un mando que se arrastra manda decenas de pasos por
         segundo: cada uno era un escalón en la curva, y el escalón se oía. Lo que
         construye el motor al montar se pone YA —si no, cada reproducción y cada
         exportación empezarían deslizándose desde los valores de fábrica—;
         después, cada paso llega deslizándose con 5 ms de constante de tiempo.
         No se cancela nada: la automatización va por `param()`, con sus propias
         rampas, y un toque de mando no se la lleva por delante. */
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      return {
        in: nodo, out: nodo, node: nodo,
        param(k) {
          return k === 'tab' ? null : { p: pr(k), lin: true };
        },
        set(k, v) {
          if (k === 'tab') nodo.port.postMessage({ t: 'p', k, v: +v });
          else if (!listo) pr(k).value = +v;
          else pr(k).setTargetAtTime(+v, ctx.currentTime, 0.005);
        }
      };
    }
  },

  /* =========================================================================
     DUBLAY · eco de cinta al modo del RE-201
     El DSP está en el worklet, con su banner. Lo que se decide aquí:

     · UN MANDO DE TIEMPO Y NO TRES. Los tres cabezales salen de uno: en la
       máquina están atornillados donde están y lo que se mueve es el motor.
       Tres mandos independientes serían otro aparato —y uno peor, porque se
       pierde la figura al cambiar de tempo—.
     · SINCRONIZADO O LIBRE, y el panel enseña uno u otro. Con AL TEMPO manda
       la división y con LIBRE los milisegundos, y enseñar los dos a la vez
       sería enseñar un control que no hace nada. Es lo mismo que hace LeFou.
     · EL MUELLE TIENE SU PROPIO MANDO. El selector del aparato tiene doce
       posiciones que mezclan cabezales y reverb en combinaciones fijas; aquí
       son siete combinaciones de cabezal por un lado y un mando de muelle por
       otro. Es lo mismo y además deja combinaciones que el original no tiene.
     ======================================================================= */
  dublay: { cat: 'eco',
    resumen: 'Eco de cinta inspirado en el Roland RE-201',
    resumenEn: 'Tape echo inspired by the Roland RE-201',
    n: 'Dublay',
    layout: dev => [
      (+dev.params.sync > 0.5)
        ? { t: 'CINTA', sw: ['modo', 'sync'], swAbajo: 1,
            elige: { k: 'div', opts: () => DBL_DIVN.map((n, i) => [i, n]) }, rows: [['fb', 'wow']] }
        : { t: 'CINTA', sw: ['modo', 'sync'], swAbajo: 1, rows: [['ms', 'fb', 'wow']] },
      /* COLOR y no TONO: en la casa TONO es la ALTURA —FourMS, Trashpler,
         Modulor— y en inglés sale PITCH. Y COLOR también en inglés: Lord
         Labsubs lo quiso igual en los dos idiomas (3-oct-2026). */
      { t: 'COLOR', cols: [['grave', 'agudo'], ['sat', 'rev']] },
      { t: 'SALIDA', cols: [['mix', 'out']] }
    ],
    p: [
      { k: 'modo', n: 'Cabezales', min: 0, max: 6, d: 4, step: 1, sw: DBL_NOM, sec: 'CINTA' },
      /* `hook`: decide QUÉ MANDOS se dibujan —el tiempo libre o la división—,
         así que repinta la cadena. Misma lección que Revival y LeFou. */
      { k: 'sync', n: 'Sincronía', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'CINTA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'div', n: 'División', min: 0, max: 7, d: 3, step: 1, sw: DBL_DIVN, sec: 'CINTA' },
      { k: 'ms', n: 'Tiempo', min: 20, max: 1200, d: 300, u: ' ms', log: 1, sec: 'CINTA' },
      /* La realimentación llega a 100 y el lazo lo multiplica por 1,05: a
         fondo SE AUTOOSCILA, que es la mitad de la gracia del aparato. Un tope
         en 0,95 habría sido un delay con una cinta dibujada encima. */
      { k: 'fb', n: 'Intensidad', min: 0, max: 100, d: 35, u: ' %', sec: 'CINTA' },
      { k: 'wow', n: 'Wow', min: 0, max: 100, d: 30, u: ' %', sec: 'CINTA' },
      { k: 'grave', n: 'Graves', min: -12, max: 12, d: 0, u: ' dB', sec: 'COLOR' },
      { k: 'agudo', n: 'Agudos', min: -12, max: 12, d: 0, u: ' dB', sec: 'COLOR' },
      { k: 'sat', n: 'Cinta', min: 0, max: 100, d: 30, u: ' %', sec: 'COLOR' },
      { k: 'rev', n: 'Muelle', min: 0, max: 100, d: 25, u: ' %', sec: 'COLOR' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 30, u: ' %', sec: 'SALIDA' },
      { k: 'out', n: 'Nivel', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }],
    build(ctx, host) { return buildWorkletEstereo(ctx, 'dublay-proc', host); }
  },

  /* =========================================================================
     BRIGADIER · delay BBD a la manera del Moog MF-104Z
     El DSP está en el worklet, con su banner. Lo que se decide aquí:
     · LAS CIFRAS DEL APARATO. Realimentación y Mezcla van de 0 a 10, como en
       el panel del Z, porque su manual habla en esas cifras —«a 8 los ecos se
       sostienen»— y así se leen igual aquí. El tiempo, en milisegundos.
     · EL PANEL DEL PEDAL Y UNA SECCIÓN DEL MF-104M: RETARDO con los tres
       mandos de actuación —Tiempo, Realimentación, Mezcla— y sus dos
       interruptores, LAZO con el EXT. LOOP y su LOOP GAIN, NIVELES con el Drive,
       la Salida y las dos luces, y el LFO, que el Z no tiene.
     · EL TIEMPO SE LEE COMO SUENA: en LARGO el mando es el mismo y la cifra
       sale por dos (el `format` del layout); en PARTIDO salen las dos, la de
       la línea corta y la de la larga. En el carril de automatización, en la
       escala de CORTO, que es la del mando.
     · AL TEMPO, la figura va en un desplegable DENTRO de la fila de mandos
       (`brgDivision`, por `propio`), en el sitio del Tiempo. Con un `elige`
       cada sección de al lado reservaría su renglón, y el LFO —que dibuja su
       fila antes de esa reserva— se quedaría por encima de los demás mandos.
     · LO QUE NO HACE NADA NO SE ENSEÑA: la Ganancia de lazo sólo con ANILLO o
       FILTRO —en el aparato, LOOP GAIN no hace nada con INT. LOOP—, cada
       procesador del lazo, sólo con el suyo, y la Profundidad, sólo en
       PARTIDO, debajo de la Mezcla. Los tres interruptores que cambian lo
       que se dibuja repintan la cadena (`hook`).
     ======================================================================= */
  brigadier: { cat: 'eco',
    resumen: 'Delay BBD inspirado en el Moog MF-104Z',
    resumenEn: 'Bucket-brigade delay inspired by the Moog MF-104Z',
    n: 'Brigadier',
    layout: dev => {
      const p = dev.params, rango = brgRangoDe(p), alTempo = +p.sync > 0.5;
      const lazo = Math.round(+p.lazo) || 0;
      const tiempo = ['t', 'Tiempo', { format: v => rango === 2
        ? Math.round(+v) + '/' + Math.round(+v * 2) + ' ms' : Math.round(+v * (rango ? 2 : 1)) + ' ms' }];
      const mezcla = rango === 2 ? ['mix', 'prof'] : ['mix'];
      const retardo = alTempo
        ? { t: 'RETARDO', sw: ['lng', 'sync'], cols: [['fb'], mezcla], propio: (d, ap) => brgDivision(d, ap), propioLado: 1 }
        : { t: 'RETARDO', sw: ['lng', 'sync'], cols: [[tiempo, 'fb'], mezcla] };
      /* «Ganancia» a secas en el panel: la sección ya dice LAZO. El carril
         la llama por su nombre entero. */
      const lg = ['lg', 'Ganancia'];
      const enLazo = lazo === 1 ? [['rf', 'rm'], [lg]] : lazo === 2 ? [['fc', 'fq'], [lg]] : null;
      return [
        retardo,
        enLazo ? { t: 'LAZO', sw: ['lazo'], cols: enLazo } : { t: 'LAZO', sw: ['lazo'] },
        { t: 'LFO', lfos: [1], lfoSolo: 1, cols: [['lam']] },
        { t: 'NIVELES', cols: [['drv', 'out']], visor: { lado: 1, w: 112, h: 124 } }
      ];
    },
    p: [
      /* LINEAL, como el aparato: «el mando está calibrado directamente en
         tiempo», y su reloj hace que el retardo crezca en proporción exacta a
         la tensión de control. */
      { k: 't', n: 'Tiempo', min: 50, max: 500, d: 300, u: ' ms', sec: 'RETARDO' },
      { k: 'lng', n: 'Rango', min: 0, max: 2, d: 0, step: 1, sw: ['CORTO', 'LARGO', 'PARTIDO'], sinApagado: 1, sec: 'RETARDO',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'sync', n: 'Sincronía', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'AL TEMPO'], sec: 'RETARDO',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'div', n: 'División', min: 0, max: 10, d: 4, step: 1, sw: BRG_DIVN, sec: 'RETARDO' },
      /* Llega a 10 y en el worklet es fb/8: a 8 la ganancia del lazo es 1 y
         por encima los ecos crecen hasta la saturación de los cubos. */
      { k: 'fb', n: 'Realimentación', min: 0, max: 10, d: 3.5, format: brgCifra, sec: 'RETARDO' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 10, d: 3, format: brgCifra, sec: 'RETARDO' },
      /* Sólo en PARTIDO. Nace abierta del todo: es lo que se busca al
         elegirlo, y a un proyecto de antes no le cambia nada. */
      { k: 'prof', n: 'Profundidad', min: 0, max: 100, d: 100, u: ' %', sec: 'RETARDO' },
      { k: 'lazo', n: 'Lazo', min: 0, max: 2, d: 0, step: 1, sw: BRG_LAZOS, sec: 'LAZO',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'rf', n: 'Frecuencia', min: 0.6, max: 4000, d: 240, u: ' Hz', log: 1, sec: 'LAZO' },
      { k: 'rm', n: 'Cantidad', min: 0, max: 10, d: 10, format: brgCifra, sec: 'LAZO' },
      { k: 'fc', n: 'Corte', min: 20, max: 12000, d: 1200, u: ' Hz', log: 1, sec: 'LAZO' },
      { k: 'fq', n: 'Resonancia', min: 0, max: 10, d: 0, format: brgCifra, sec: 'LAZO' },
      { k: 'lg', n: 'Ganancia de lazo', min: -24, max: 24, d: 0, u: ' dB', sec: 'LAZO' },
      { k: 'l1s', n: 'Forma', min: 0, max: 5, d: 0, step: 1, sw: BRG_LFO, sec: 'LFO' },
      { k: 'l1sy', n: 'Sincronía', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'SINC'], sec: 'LFO' },
      { k: 'l1dv', n: 'División', min: 0, max: 9, d: 4, step: 1, sw: LEFO_DIVN, sec: 'LFO' },
      { k: 'l1r', n: 'Frecuencia', min: 0.05, max: 50, d: 0.5, u: ' Hz', log: 1, sec: 'LFO' },
      { k: 'lam', n: 'Cantidad', min: 0, max: 100, d: 0, u: ' %', sec: 'LFO' },
      { k: 'drv', n: 'Drive', min: -12, max: 24, d: 0, u: ' dB', sec: 'NIVELES' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'NIVELES' }],
    /* Nace con sus mandos por las opciones del nodo, como RetrAmp: el tiempo
       del primer bloque es el suyo y no el de fábrica. Lo que manda de vuelta
       —cada 1024 muestras— son las dos luces, el tiempo y el reloj, y en
       PARTIDO el tiempo y el reloj de la línea larga (si no, dos ceros); las
       luces caen despacio, como las de verdad. */
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) p[k] = +dev.params[k];
      const h = buildWorkletEstereo(ctx, 'brigadier-proc', host, { p });
      h.est = null; h.ledE = -200; h.ledL = -200;
      h.node.port.onmessage = e => {
        const v = e.data;
        if (!v || v.length !== 7) return;
        h.est = v;
        h.ledE = Math.max(v[0], h.ledE - 3);
        h.ledL = Math.max(v[1], h.ledL - 3);
      };
      return h;
    }
  },

  /* =========================================================================
     FLUXOVA · desplazador de frecuencia
     El DSP está en el worklet, con su banner. Lo que se decide aquí:

     · DOS MANDOS DE FRECUENCIA que se suman, como el grueso y el fino de un
       oscilador: con un mando de ±5 kHz no se acierta a 0,3 Hz, y ahí está
       la mitad del efecto —los batidos lentos y la espiral—. Y el grueso va
       de −500 a +500 Hz con un ×10 al lado, a petición de Lord Labsubs: así
       el recorrido del mando es el de lo que más se usa.
     · De fábrica NO DESPLAZA —0 Hz— y SENTIDO está en el centro, LOS DOS.
     · SENTIDO es el mando de mezcla del 1630 entre sus dos salidas: −1 todo
       ABAJO, +1 todo ARRIBA, y en el centro las dos a la vez, que es una
       modulación en anillo.
     · Lo continuo es AudioParam, como en WS01/W: un LeFou o un carril sobre
       FRECUENCIA barre muestra a muestra en vez de escalonarse, y un toque de
       mando llega deslizándose. ESPEJO es una elección y va por el puerto.
     ======================================================================= */
  fluxova: { cat: 'mod',
    resumen: 'Desplazador de frecuencia inspirado en el Bode/Moog 1630',
    resumenEn: 'Frequency shifter inspired by the Bode/Moog 1630',
    n: 'Fluxova', p: [
      { k: 'hz', n: 'Frecuencia', min: -500, max: 500, d: 0, u: ' Hz', sec: 'DESPLAZAMIENTO' },
      { k: 'x10', n: 'Multiplicador', min: 0, max: 1, d: 0, step: 1, sw: ['×1', '×10'], sec: 'DESPLAZAMIENTO' },
      { k: 'fino', n: 'Fino', min: -20, max: 20, d: 0, u: ' Hz', sec: 'DESPLAZAMIENTO' },
      { k: 'sent', n: 'Sentido', min: -1, max: 1, d: 0, sec: 'DESPLAZAMIENTO', format: flxSentido },
      { k: 'est', n: 'Estéreo', min: 0, max: 1, d: 0, step: 1, sw: ['IGUAL', 'ESPEJO'], sec: 'DESPLAZAMIENTO' },
      { k: 'fb', n: 'Realim.', min: 0, max: 95, d: 0, u: ' %', sec: 'REALIMENTACIÓN' },
      { k: 'ret', n: 'Retardo', min: 1, max: 1000, d: 120, u: ' ms', log: 1, sec: 'REALIMENTACIÓN' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
      { k: 'out', n: 'Nivel', min: -24, max: 6, d: 0, u: ' dB', sec: 'SALIDA' }],
    layout: [
      { t: 'DESPLAZAMIENTO', sw: ['x10', 'est'], cols: [['hz', 'fino'], ['sent']] },
      { t: 'REALIMENTACIÓN', cols: [['fb', 'ret']] },
      { t: 'SALIDA', cols: [['mix', 'out']] }
    ],
    build(ctx) {
      const nodo = nuevoWorklet(ctx, 'fluxova-proc', WK_ESTEREO);
      const pr = k => nodo.parameters.get(k);
      // lo que pone el motor al montar va de golpe; después, deslizándose
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      return {
        in: nodo, out: nodo, node: nodo,
        param(k) { return k === 'est' || k === 'x10' ? null : { p: pr(k), lin: true }; },
        set(k, v) {
          if (k === 'est' || k === 'x10') nodo.port.postMessage({ t: 'p', k, v: +v });
          else if (!listo) pr(k).value = +v;
          else pr(k).setTargetAtTime(+v, ctx.currentTime, 0.005);
        }
      };
    }
  },

  /* ---- ATUNA ----
     Corrección de tono de voz. El DSP en el worklet (banner ATUNA); la
     máscara y el reparto de notas, en el banner ATUNA del hilo principal.
     `lat`: 40 ms fijos, los que necesita un grano de la voz más grave que
     detecta; fijos para que el PDC no tenga que perseguirlos. */
  atuna: { cat: 'mod',
    resumen: 'Corrector de afinación para voz',
    resumenEn: 'Pitch corrector for vocals',
    n: 'aTuna',
    lat: (p, sr) => Math.round(0.040 * (sr || 48000)),
    p: [
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['ESCALA', 'MIDI'], sec: 'NOTA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'mtr', n: 'Pista MIDI', d: '', noauto: 1, sec: 'NOTA' },
      { k: 'esc', n: 'Escala de', min: 0, max: 1, d: 0, step: 1, sw: ['PROYECTO', 'PROPIA'], sec: 'ESCALA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'ton', n: 'Tónica', min: 0, max: 11, d: 0, step: 1, sec: 'ESCALA', format: v => NOTE_NAMES[Math.round(v) % 12] },
      { k: 'escl', n: 'Escala', min: 0, max: 11, d: 0, step: 1, sec: 'ESCALA', format: v => T(ATN_ESCALAS[Math.round(v)] || '') },
      { k: 'tsp', n: 'Seguir la transposición', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'TRANSPOSICIÓN'], sec: 'ESCALA' },
      { k: 'vel', n: 'Rapidez', min: 0, max: 400, d: 20, step: 1, u: ' ms', sec: 'CORRECCIÓN' },
      { k: 'hum', n: 'Humanizar', min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'CORRECCIÓN' },
      { k: 'tr', n: 'Transponer', min: -12, max: 12, d: 0, step: 1, u: ' st', sec: 'CORRECCIÓN' },
      { k: 'rango', n: 'Voz', min: 0, max: 1, d: 0, step: 1, sw: ['GRAVE', 'AGUDA'], sec: 'CORRECCIÓN' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'CORRECCIÓN' }
    ],
    /* ESCALA no se enseña en modo MIDI: ahí las notas las dice la pista. */
    layout: dev => [
      { t: 'NOTA', sw: ['modo'], propio: atnPanelNota, visor: { w: 170, h: 100 } }
    ].concat(+dev.params.modo > 0.5 ? [] : [{ t: 'ESCALA', sw: ['esc', 'tsp'], propio: atnPanelEscala }])
      .concat([{ t: 'CORRECCIÓN', sw: ['rango'], cols: [['vel', 'hum'], ['tr', 'out']] }]),
    build(ctx, host, dev) {
      const nodo = nuevoWorklet(ctx, 'atuna-proc', WK_ESTEREO);
      const sal = nodoSalida(ctx); nodo.connect(sal.g);
      const h = { in: nodo, out: sal.g, node: nodo, vis: null };
      const mandar = (k, v) => nodo.port.postMessage({ t: 'p', k, v });
      h.mascara = () => mandar('mask', atnMascara(dev ? dev.params : {}));
      h.set = (k, v) => {
        if (k === 'out') { sal.poner(v); return; }
        if (k === 'esc' || k === 'ton' || k === 'escl') { h.mascara(); return; }
        if (k === 'mtr') return;
        mandar(k, +v);
      };
      /* Una nota de la pista MIDI elegida, con su encendido y su apagado en
         tiempo del contexto. Se corre lo que tarda el audio en llegar a este
         aTuna (`_pdcOff`, lo pone el motor): la nota tiene que caer a la vez
         que la voz que corrige, no antes. */
      h.nota = (ton, toff, p) => {
        const off = h._pdcOff || 0, sr = ctx.sampleRate;
        nodo.port.postMessage({ t: 'n', f: Math.round((ton + off) * sr), on: 1, p });
        nodo.port.postMessage({ t: 'n', f: Math.round((toff + off) * sr), on: 0, p });
      };
      /* Al parar, nada queda sostenido. */
      h.transporte = a => { if (!a.on) nodo.port.postMessage({ t: 'limpia' }); };
      h.transp = (tt, v) => nodo.port.postMessage({ t: 'tp', f: Math.round((tt + (h._pdcOff || 0)) * ctx.sampleRate), v });
      nodo.port.onmessage = e => { const m = e.data; if (m && m.t === 'vis') h.vis = m; };
      h.mascara();
      return h;
    }
  },

  /* ---- GOSPELIA ----
     Armonizador: hasta cuatro voces sacadas de la que se canta. El DSP en el
     worklet (banner GOSPELIA), que hereda el de aTuna; la escala, la pista
     MIDI y el reparto de notas son los de aTuna (`ATN_TIPOS`). `lat`: los
     mismos 40 ms. */
  gospelia: { cat: 'mod',
    resumen: 'Armonizador de voz',
    resumenEn: 'Vocal harmoniser',
    n: 'Gospelia',
    lat: (p, sr) => Math.round(0.040 * (sr || 48000)),
    p: [
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['ESCALA', 'MIDI'], sec: 'NOTA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'mtr', n: 'Pista MIDI', d: '', noauto: 1, sec: 'NOTA' },
      { k: 'esc', n: 'Escala de', min: 0, max: 1, d: 0, step: 1, sw: ['PROYECTO', 'PROPIA'], sec: 'ESCALA',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'ton', n: 'Tónica', min: 0, max: 11, d: 0, step: 1, sec: 'ESCALA', format: v => NOTE_NAMES[Math.round(v) % 12] },
      { k: 'escl', n: 'Escala', min: 0, max: 11, d: 0, step: 1, sec: 'ESCALA', format: v => T(ATN_ESCALAS[Math.round(v)] || '') },
      { k: 'tsp', n: 'Seguir la transposición', min: 0, max: 1, d: 0, step: 1, sw: ['LIBRE', 'TRANSPOSICIÓN'], sec: 'ESCALA' },
      ...gspVoces(),
      { k: 'hum', n: 'Humanizar', min: 0, max: 100, d: 30, step: 1, u: ' %', sec: 'CORO' },
      { k: 'fmt', n: 'Formantes', min: -6, max: 6, d: 0, u: ' st', sec: 'CORO' },
      { k: 'mez', n: 'Mezcla', min: 0, max: 100, d: 50, step: 1, u: ' %', sec: 'CORO' },
      { k: 'rango', n: 'Voz', min: 0, max: 1, d: 0, step: 1, sw: ['GRAVE', 'AGUDA'], sec: 'CORO' }
    ],
    /* Una sección por voz, en un cuadro de 2×2 como el Lowpass Gate de
       HarmOSC: cuatro mandos apilados no caben bajo la regla de Raids. En
       modo MIDI el Intervalo no se enseña —la nota la dice la pista—, igual
       que la ESCALA. */
    layout: dev => {
      const midi = +dev.params.modo > 0.5;
      const voz = v => ({ t: 'VOZ ' + v, cols: midi
        ? [[['n' + v, 'Nivel'], ['pn' + v, 'Paneo']], [['d' + v, 'Desafinar']]]
        : [[['i' + v, 'Intervalo'], ['n' + v, 'Nivel']], [['pn' + v, 'Paneo'], ['d' + v, 'Desafinar']]] });
      return [{ t: 'NOTA', sw: ['modo'], propio: atnPanelNota, visor: { w: 170, h: 100 } }]
        .concat(midi ? [] : [{ t: 'ESCALA', sw: ['esc', 'tsp'], propio: atnPanelEscala }])
        .concat([1, 2, 3, 4].map(voz))
        .concat([{ t: 'CORO', sw: ['rango'], cols: [['hum', 'fmt'], ['mez']] }]);
    },
    build(ctx, host, dev) {
      const nodo = nuevoWorklet(ctx, 'gospelia-proc', WK_ESTEREO);
      const h = { in: nodo, out: nodo, node: nodo, vis: null };
      const mandar = (k, v) => nodo.port.postMessage({ t: 'p', k, v });
      h.mascara = () => mandar('mask', atnMascara(dev ? dev.params : {}));
      h.set = (k, v) => {
        if (k === 'esc' || k === 'ton' || k === 'escl') { h.mascara(); return; }
        if (k === 'mtr') return;
        mandar(k, +v);
      };
      /* Las notas de la pista MIDI, como en aTuna: corridas lo que tarda el
         audio en llegar aquí (`_pdcOff`). */
      h.nota = (ton, toff, p) => {
        const off = h._pdcOff || 0, sr = ctx.sampleRate;
        nodo.port.postMessage({ t: 'n', f: Math.round((ton + off) * sr), on: 1, p });
        nodo.port.postMessage({ t: 'n', f: Math.round((toff + off) * sr), on: 0, p });
      };
      h.transporte = a => { if (!a.on) nodo.port.postMessage({ t: 'limpia' }); };
      h.transp = (tt, v) => nodo.port.postMessage({ t: 'tp', f: Math.round((tt + (h._pdcOff || 0)) * ctx.sampleRate), v });
      nodo.port.onmessage = e => { const m = e.data; if (m && m.t === 'vis') h.vis = m; };
      h.mascara();
      return h;
    }
  },

  /* =========================================================================
     VARIPITCH · el desplazador de tono (antes VariShift)
     El DSP está en el worklet, con su banner: tres modos con su latencia
     —VOZ 40 ms, GENERAL 14, PRECISO 2048 muestras—, que la PDC sigue al
     cambiar (`latK`). FORMANTES sólo se enseña en VOZ y en PRECISO: en GENERAL
     los formantes van con el tono y no hay nada que mover. VOZ enseña además
     dónde busca el detector, como aTuna.
     ======================================================================= */
  varipitch: { cat: 'mod',
    resumen: 'Desplazador de tono',
    resumenEn: 'Pitch shifter',
    n: 'VariPitch',
    lat: (p, sr) => varipitchLatencia(p.modo, sr || 48000),
    latTope: sr => Math.max(varipitchLatencia(0, sr || 48000), varipitchLatencia(1, sr || 48000), varipitchLatencia(2, sr || 48000)),
    latK: ['modo'],
    p: [
      { k: 'modo', n: 'Modo', min: 0, max: 2, d: 1, step: 1, sw: ['VOZ', 'GENERAL', 'PRECISO'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'st', n: 'Tono', min: -24, max: 24, d: 0, step: 1, u: ' st' },
      { k: 'fino', n: 'Fino', min: -100, max: 100, d: 0, step: 1, u: ' ct' },
      { k: 'ancho', n: 'Ancho', min: 0, max: 50, d: 0, step: 1, u: ' ct' },
      { k: 'gl', n: 'Deslizar', min: 0, max: 2, d: 0, u: ' s' },
      { k: 'fmt', n: 'Formantes', min: -12, max: 12, d: 0, u: ' st' },
      { k: 'rango', n: 'Voz', min: 0, max: 1, d: 0, step: 1, sw: ['GRAVE', 'AGUDA'] },
      { k: 'fb', n: 'Realimentación', min: 0, max: 95, d: 0, step: 1, u: ' %' },
      { k: 'ret', n: 'Retardo', min: 10, max: 1000, d: 250, u: ' ms', log: 1 },
      { k: 'mez', n: 'Mezcla', min: 0, max: 100, d: 100, step: 1, u: ' %' }
    ],
    layout: dev => {
      const m = Math.round(+dev.params.modo);
      return [{ t: 'TONO', sw: ['modo'], cols: [['st', 'fino'], ['ancho', 'gl']] }]
        .concat(m === 0 ? [{ t: 'VOZ', sw: ['rango'], cols: [['fmt']] }] : m === 2 ? [{ t: 'FORMANTES', cols: [['fmt']] }] : [])
        .concat([{ t: 'REALIMENTACIÓN', cols: [['fb', 'ret']] }, { t: 'SALIDA', cols: [['mez']] }]);
    },
    /* Nace con sus mandos —el modo el primero— por las opciones del nodo. */
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) p[k] = +dev.params[k];
      return buildWorkletEstereo(ctx, 'varipitch-proc', null, { p });
    }
  },

  /* =========================================================================
     TAPELAB · una máquina de cinta a partir de CHOW Tape
     El DSP está en el worklet, con su banner —y con por qué está escrito
     desde el artículo y no desde el código—. La sección del tono se llama
     ÉNFASIS y no TONO porque en la casa TONO es la altura —la de FourMS,
     la de Trashpler— y en inglés sería PITCH; y el grosor de la cinta es
     ESPESOR porque «Grosor» ya es el ancho del pincel del ANS58. Aquí, la ficha y el panel: ocho
     secciones en el orden de la señal, cada una de 234 px como mucho, y las
     que no hacen nada en su posición de fábrica —compresión, wow y flutter,
     degradación y chew— arrancan a cero en vez de llevar un interruptor:
     un mando a cero es la sección apagada. Las PÉRDIDAS sí lo llevan, porque
     cualquier posición de sus cinco mandos colorea.
     Los nombres de la ficha son únicos —son lo que sale en el selector de
     automatización, donde no hay sección que los sitúe— y el panel les pone
     el rótulo corto de su sección.
     ======================================================================= */
  tapelab: { cat: 'dist',
    resumen: 'Máquina de cinta, a partir de CHOW Tape',
    resumenEn: 'Tape machine, based on CHOW Tape',
    n: 'TapeLab',
    /* El sobremuestreador de la histéresis, medio FIR de las pérdidas (32) y
       los 5 ms del centro de la línea del wow. Fija, aunque la sección esté
       quieta: ver el banner TAPELAB del worklet. */
    lat: (p, sr) => SOBRE4_LAT + 32 + Math.round(0.005 * (sr || 48000)),
    layout: [
      { t: 'ENTRADA', cols: [['inG', 'outG', 'mix']] },
      { t: 'CINTA', cols: [['drive', 'sat', 'bias']] },
      { t: 'ÉNFASIS', cols: [['bass', 'treble', ['tfreq', 'Frecuencia']]] },
      { t: 'COMPRESIÓN', cols: [[['camt', 'Cantidad'], 'catk', 'crel']] },
      { t: 'PÉRDIDAS', sw: ['lOn'], swDer: 1, cols: [[['speed', 'Vel. cinta'], 'spacing', 'thick'], ['gap', 'azim']] },
      { t: 'WOW Y FLUTTER', cols: [['fdep', ['frate', 'Vel. flutter']], ['wdep', ['wrate', 'Vel. wow']], [['wvar', 'Variación'], 'wdrift']] },
      { t: 'DEGRADACIÓN', cols: [[['ddep', 'Profundidad'], ['damt', 'Cantidad']], [['dvar', 'Variación'], 'denv']] },
      { t: 'CHEW', cols: [[['cdep', 'Profundidad'], ['cfreq', 'Frecuencia'], ['cvar', 'Variación']]] }
    ],
    p: [
      { k: 'inG', n: 'Entrada', min: -24, max: 24, d: 0, u: ' dB', sec: 'ENTRADA' },
      { k: 'outG', n: 'Salida', min: -24, max: 24, d: 0, u: ' dB', sec: 'ENTRADA' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, u: ' %', sec: 'ENTRADA' },
      { k: 'drive', n: 'Drive', min: 0, max: 100, d: 50, u: ' %', sec: 'CINTA' },
      { k: 'sat', n: 'Saturación', min: 0, max: 100, d: 50, u: ' %', sec: 'CINTA' },
      { k: 'bias', n: 'Bias', min: 0, max: 100, d: 50, u: ' %', sec: 'CINTA' },
      { k: 'bass', n: 'Graves', min: -12, max: 12, d: 0, u: ' dB', sec: 'ÉNFASIS' },
      { k: 'treble', n: 'Agudos', min: -12, max: 12, d: 0, u: ' dB', sec: 'ÉNFASIS' },
      { k: 'tfreq', n: 'Frecuencia del tono', min: 50, max: 8000, d: 500, u: ' Hz', log: 1, sec: 'ÉNFASIS' },
      { k: 'camt', n: 'Compresión', min: 0, max: 9, d: 0, u: ' dB', sec: 'COMPRESIÓN' },
      { k: 'catk', n: 'Ataque', min: 0.1, max: 50, d: 5, u: ' ms', log: 1, sec: 'COMPRESIÓN' },
      { k: 'crel', n: 'Liberación', min: 10, max: 1000, d: 100, u: ' ms', log: 1, sec: 'COMPRESIÓN' },
      { k: 'lOn', n: 'Pérdidas', min: 0, max: 1, d: 1, step: 1, sw: ['OFF', 'ON'], sec: 'PÉRDIDAS' },
      { k: 'speed', n: 'Velocidad de cinta', min: 1, max: 30, d: 15, u: ' ips', log: 1, sec: 'PÉRDIDAS' },
      { k: 'spacing', n: 'Separación', min: 0, max: 20, d: 0.5, u: ' µm', sec: 'PÉRDIDAS' },
      { k: 'thick', n: 'Espesor', min: 0, max: 50, d: 5, u: ' µm', sec: 'PÉRDIDAS' },
      { k: 'gap', n: 'Entrehierro', min: 0.5, max: 20, d: 2, u: ' µm', log: 1, sec: 'PÉRDIDAS' },
      { k: 'azim', n: 'Azimut', min: -5, max: 5, d: 0, u: '°', sec: 'PÉRDIDAS' },
      { k: 'fdep', n: 'Flutter', min: 0, max: 100, d: 0, u: ' %', sec: 'WOW Y FLUTTER' },
      { k: 'frate', n: 'Vel. flutter', min: 0.5, max: 20, d: 5, u: ' Hz', log: 1, sec: 'WOW Y FLUTTER' },
      { k: 'wdep', n: 'Wow', min: 0, max: 100, d: 0, u: ' %', sec: 'WOW Y FLUTTER' },
      { k: 'wrate', n: 'Vel. wow', min: 0.05, max: 2, d: 0.5, u: ' Hz', log: 1, sec: 'WOW Y FLUTTER' },
      { k: 'wvar', n: 'Variación del wow', min: 0, max: 100, d: 0, u: ' %', sec: 'WOW Y FLUTTER' },
      { k: 'wdrift', n: 'Deriva', min: 0, max: 100, d: 0, u: ' %', sec: 'WOW Y FLUTTER' },
      { k: 'ddep', n: 'Degradación', min: 0, max: 100, d: 0, u: ' %', sec: 'DEGRADACIÓN' },
      { k: 'damt', n: 'Desgaste', min: 0, max: 100, d: 0, u: ' %', sec: 'DEGRADACIÓN' },
      { k: 'dvar', n: 'Variación del desgaste', min: 0, max: 100, d: 0, u: ' %', sec: 'DEGRADACIÓN' },
      { k: 'denv', n: 'Envolvente', min: 0, max: 100, d: 0, u: ' %', sec: 'DEGRADACIÓN' },
      { k: 'cdep', n: 'Chew', min: 0, max: 100, d: 0, u: ' %', sec: 'CHEW' },
      { k: 'cfreq', n: 'Frecuencia del chew', min: 0, max: 100, d: 50, u: ' %', sec: 'CHEW' },
      { k: 'cvar', n: 'Variación del chew', min: 0, max: 100, d: 0, u: ' %', sec: 'CHEW' }],
    build(ctx) { return buildWorkletEstereo(ctx, 'tapelab-proc'); }
  },


  /* =========================================================================
     RETRAMP · cuatro previos de micro
     El DSP está en el worklet: los previos (banner PREVIOS DE RETRAMP) y lo
     que los rodea (banner RETRAMP). Aquí, la ficha y el panel, que enseña
     sólo lo que hace algo con el modelo puesto: PREVIO —el MODELO, la FASE,
     GANANCIA y SALIDA, que valen para los cuatro—, VÁLVULA —VOZ y NIVEL, que
     sólo existen en ella— y PASO ALTO.
     · La FASE va en la barra del PREVIO, con su símbolo, como en el Labstrip:
       Ø y ⦵ se leen solos en cualquier sección. El PASO ALTO no: sus
       posiciones son cifras —«80 Hz»— y necesitan la sección que las nombre.
     · GANANCIA y SALIDA van juntas porque se usan juntas: una empuja y sube el
       nivel, la otra lo devuelve. No hay compensación automática, como en el
       aparato; si la hubiera, el NIVEL de la VÁLVULA dejaría de tener sentido
       (NOTAS de la VÁLVULA, duda 3).
     ======================================================================= */
  retramp: { cat: 'dist',
    resumen: 'Preamplificador de micrófono',
    resumenEn: 'Microphone preamp',
    n: 'RetrAmp',
    /* Los cuatro previos corren a ×4 con `Sobre(4)`: 36 muestras en los
       cuatro, fijas cambie el modelo o no. */
    lat: () => SOBRE4_LAT,
    layout: dev => [
      { t: 'PREVIO', sw: ['mod', 'fase'], rows: [['gan', 'sal']] },
      ...(Math.round(+dev.params.mod) === 2 ? [{ t: 'VÁLVULA', sw: ['voz'], rows: [['niv']] }] : []),
      { t: 'PASO ALTO', sw: ['hp'] }
    ],
    p: [
      /* El índice del MODELO es lo que guarda el proyecto: uno nuevo va AL
         FINAL. Cambiarlo cambia qué secciones dibuja el panel, y por eso su
         `hook` repinta la cadena. */
      { k: 'mod', n: 'Modelo', min: 0, max: 3, d: 0, step: 1, sw: ['CLASE A', 'DISCRETO', 'VÁLVULA', 'CONSOLA'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'gan', n: 'Ganancia', min: -12, max: 30, d: 0, u: ' dB' },
      { k: 'sal', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB' },
      { k: 'fase', n: 'Fase', min: 0, max: 1, d: 0, step: 1, sw: ['Ø', '⦵'] },
      /* Las posiciones del 1073, OFF incluido. */
      { k: 'hp', n: 'Paso alto', min: 0, max: 4, d: 0, step: 1, sw: ['OFF', '50 Hz', '80 Hz', '160 Hz', '300 Hz'] },
      /* Los de la VÁLVULA, con su `sec`: agrupa la tabla de la guía y va
         delante del nombre en el carril de automatización. */
      { k: 'niv', n: 'Nivel', min: -30, max: 20, d: 0, u: ' dB', sec: 'VÁLVULA' },
      { k: 'voz', n: 'Voz', min: 0, max: 1, d: 0, step: 1, sw: ['MODERNA', 'CLÁSICA'], sinApagado: 1, sec: 'VÁLVULA' }],
    /* Nace con sus mandos —el modelo el primero— por las opciones del nodo:
       ver el constructor de `RetrAmpProcessor`. */
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) p[k] = +dev.params[k];
      return buildWorkletEstereo(ctx, 'retramp-proc', null, { p });
    }
  },

  /* =========================================================================
     JUPITER · distorsión multibanda de cuatro bandas
     El DSP está en el worklet, con su banner, y los rótulos en el suyo,
     delante de `DEVICES`. Lo que se decide aquí es el PANEL:
     · LAS CUATRO BANDAS A LA VISTA, cada una en su sección, con su efecto en
       el título: el SOLO arriba, el TIPO en un desplegable agrupado por efecto
       —veintitrés: por encima de diez, desplegable—, y dos filas de mandos:
       los dos de la distorsión y, debajo, el nivel y la mezcla de la banda.
       Lo eligió Lord Labsubs entre esto y una banda cada vez, como EQDyn.
     · LOS MANDOS SE LLAMAN COMO EN SU EFECTO y se leen en sus unidades
       (`jupMandos`): Drive y Salida en Saturn; Ganancia, Salida y —en la
       VÁLVULA— Nivel en RetrAmp; Empuje, Sesgo y Nivel en Uranus; Bits,
       Muestreo y Nivel en MyCrush. Un mando que la familia no tiene se
       esconde guardando su sitio, para que los de abajo no se muevan.
     · LOS CRUCES, en su sección: tres mandos en fila y debajo el visor, que se
       arrastra (`jupVisor`, banner JUPITER · el visor).
     ======================================================================= */
  jupiter: { cat: 'dist',
    resumen: 'Cuatro bandas con Saturn, RetrAmp, Uranus o MyCrush',
    resumenEn: 'Four bands with Saturn, RetrAmp, Uranus or MyCrush',
    n: 'Jupiter', p: jupParams(),
    /* La de Saturn y los previos de RetrAmp a ×4; las bandas de Uranus y
       MyCrush esperan lo mismo. Fija, sea cual sea el tipo de cada banda. */
    lat: () => SOBRE4_LAT,
    layout: dev => {
      const banda = i => {
        const R = jupMandos(dev.params['t' + i]);
        const a = ['a' + i, R.a[0], { format: R.a[1] }];
        const b = R.b ? ['b' + i, R.b[0], { format: R.b[1] }] : ['b' + i, null, { hueco: 1 }];
        /* El efecto va en el TÍTULO y el desplegable dice sólo el tipo: cerrado,
           un desplegable enseña lo elegido y no la cabecera de su grupo, y con
           el nombre entero —«RetrAmp · VÁLVULA CLÁSICA»— cada banda pedía 60 px
           más de ancho. Los dos mandos de la distorsión van en la fila de
           arriba y el nivel y la mezcla en la de abajo. */
        return { t: T('BANDA ' + i) + ' · ' + R.fam, sw: ['s' + i], swMini: 1, selBarra: 1,
          elige: { k: 't' + i, opts: () => jupOpciones() },
          cols: [[a, ['n' + i, R.n]], [b, 'm' + i]] };
      };
      return [
        { t: 'CRUCES', cols: [['c1'], ['c2'], ['c3']], propio: (d, ap) => jupVisor(d, ap) },
        banda(1), banda(2), banda(3), banda(4),
        { t: 'SALIDA', cols: [['mix', 'out']] }
      ];
    },
    /* Nace con sus mandos —los tipos los primeros— por las opciones del nodo,
       como RetrAmp. Lo que manda de vuelta es el pico de cada banda, en dB. */
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) for (const k in dev.params) p[k] = +dev.params[k];
      const h = buildWorkletEstereo(ctx, 'jupiter-proc', null, { p });
      h.niv = new Float64Array(4).fill(-120);
      h.node.port.onmessage = e => { const v = e.data; if (v && v.length === 4) h.niv = v; };
      return h;
    }
  },

  /* =========================================================================
     VAMP · ampli de guitarra con bafle por convolución
     El ampli en el worklet (banner VAMP · el ampli), lo que comparte con la
     interfaz en el bloque compartido (VAMP · lo que comparten), las IR en el
     banner VAMP · las IR, la carpeta de IR en VAMP · la carpeta de IR y el
     panel del bafle y el visor en VAMP · el bafle y el visor. Aquí, el GRAFO:
       entrada ─► vamp-proc ─(0: el ampli, mono)─┬─────────────► RANURA A ─► A ──┐
                     │                           └► RETARDO B ─► RANURA B ─► B ──┤
                     │                                                          ▼
                     │                       PASO ALTO (o directo) ─► PASO BAJO (o directo) ─► húmeda ─┐
                     └─(1: la entrada, estéreo, 36 muestras tarde)─────────────────────────► seca ─────┴─► Salida
     · LAS DOS SALIDAS DEL WORKLET llevan la misma latencia, SOBRE4_LAT, así
       que la MEZCLA suma alineado y la ficha la declara fija.
     · UNA RANURA son DOS CONVOLVERS, porque cambiar el `buffer` de uno
       sonando lo vacía de golpe. Una IR nueva —otra de fábrica, la propia,
       otro LARGO— entra en el que está callado y los dos se funden en 30 ms
       en S; lo que llegue mientras tanto espera a que acabe, y entra lo
       último. Fuera de línea, y al construirse, de golpe y síncrono:
       exportar no espera a nada.
     · LA SEGUNDA IR (la ranura B) es igual que la primera, con su FUENTE, su
       IR, su propia (`irb2`) y su LARGO. APAGADA no se monta: su IR no se
       prepara, la entrada no llega a sus convolvers y A suena a ganancia 1,
       así que Vamp sale como con una. ENCENDIDA, A/B reparte a potencia
       constante —A cos θ, B sen θ: en el centro, −3 dB cada una; las IR ya
       son igual de fuertes— y POLARIDAD B es el signo de la de B; lo que la
       suma suena de más por parecerse las dos se descuenta (`vampCompAB`:
       sólo hacia abajo), así que mover A/B no cambia el volumen. RETARDO B
       es un DelayNode delante de sus convolvers: el de Chrome interpola en
       recta, así que a media muestra baja 0,5 dB a 5 kHz y 1,2 a 8 kHz, y a
       una muestra entera —o a cero— es exacto.
     · `normalize` APAGADO: el nivel de cada IR lo pone `vampPreparar`, que
       las deja todas igual de fuertes con ruido rosa, y va dentro de las
       muestras.
     · PASO ALTO y PASO BAJO, biquads nativos de Butterworth detrás de la
       suma de las dos; en su tope (OFF) la señal va por una vía directa y el
       filtro se queda sin oírse, así que apagados no tocan nada. Se mueven
       por `set()`, con 10 ms de deslizamiento: cruzar OFF cambia de vía, y
       eso un AudioParam solo no lo puede hacer. A/B y POLARIDAD B también
       van por `set()`: los dos mueven las dos ganancias, y con B apagada A
       se queda en 1 pase lo que pase. RETARDO B sí es un AudioParam
       (`param()`).
     · LA IR PROPIA es un audio del proyecto (`irb`, `irb2`). Si al construir
       todavía no está —el proyecto se está abriendo y los audios llegan
       después—, suena la de fábrica y se vuelve a mirar con cada ancla del
       transporte, como la vuelta grabada de ExtInsert.
     ======================================================================= */
  vamp: { cat: 'dist',
    resumen: 'Ampli de guitarra con bafle por convolución',
    resumenEn: 'Guitar amp with a convolution cabinet',
    n: 'Vamp',
    /* El ampli corre a ×4 con `Sobre(4)`, y con SÓLO BAFLE la entrada va por
       una línea del mismo retraso: 36 muestras siempre. El bafle no añade, y
       RETARDO B retrasa a B frente a A, no a Vamp. */
    lat: () => SOBRE4_LAT,
    /* Un mando que no hace nada en el modelo puesto no se enseña: con SÓLO
       BAFLE, el previo es sólo su conmutador; con la segunda IR apagada, su
       sección también. */
    layout: dev => {
      const amp = Math.max(0, Math.min(3, Math.round(+dev.params.amp) || 0));
      const s = [];
      if (amp) s.push(
        { t: 'PREVIO', sw: ['amp'], cols: [['gan', 'pue']] },
        /* Tres mandos en columna, a 30 px: es la cuenta de Resonix. */
        { t: 'PILA DE TONO', mando: 30, cols: [['gra', 'med', 'agu']] },
        { t: 'POTENCIA', cols: [['vol'], ['pre', 'pro']] });
      else s.push({ t: 'PREVIO', sw: ['amp'] });
      /* La FUENTE arriba; en la fila, la elección de la IR (delante de las
         columnas, `propioLado`), LARGO, los dos filtros y el visor al lado,
         que dibuja la suma de las dos. */
      s.push({ t: 'BAFLE', sw: ['irf'], propioLado: 1, propio: (d, ap) => vampBafle(d, ap, ''),
        cols: [['lar'], ['hp', 'lp']], visor: { lado: 1, w: 196, h: 124, dib: 'vamp' } });
      /* La segunda, con lo mismo que la primera y cómo se juntan. */
      if (Math.round(+dev.params.b) === 1)
        s.push({ t: 'SEGUNDA IR', sw: ['b', 'irf2', 'pol2'], propioLado: 1, propio: (d, ap) => vampBafle(d, ap, '2'),
          cols: [['lar2'], ['ab', 'ret2']] });
      else s.push({ t: 'SEGUNDA IR', sw: ['b'] });
      s.push({ t: 'SALIDA', cols: [['mix', 'out']] });
      return s;
    },
    p: [
      /* El índice del MODELO es lo que guarda el proyecto: uno nuevo va AL
         FINAL. Cambiarlo cambia qué secciones dibuja el panel. */
      { k: 'amp', n: 'Modelo', min: 0, max: 3, d: 2, step: 1, sw: ['SÓLO BAFLE', 'AMERICANO', 'BRITÁNICO', 'MODERNO'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'gan', n: 'Ganancia', min: 0, max: 10, d: 3, format: v => (+v).toFixed(1), sec: 'PREVIO' },
      { k: 'pue', n: 'Puerta', min: -80, max: -20, d: -80, u: ' dB', off: -79.5, sec: 'PREVIO' },
      { k: 'gra', n: 'Graves', min: 0, max: 10, d: 5, format: v => (+v).toFixed(1), sec: 'PILA DE TONO' },
      { k: 'med', n: 'Medios', min: 0, max: 10, d: 5, format: v => (+v).toFixed(1), sec: 'PILA DE TONO' },
      { k: 'agu', n: 'Agudos', min: 0, max: 10, d: 5, format: v => (+v).toFixed(1), sec: 'PILA DE TONO' },
      { k: 'vol', n: 'Volumen', min: 0, max: 10, d: 4, format: v => (+v).toFixed(1), sec: 'POTENCIA' },
      { k: 'pre', n: 'Presencia', min: 0, max: 10, d: 5, format: v => (+v).toFixed(1), sec: 'POTENCIA' },
      { k: 'pro', n: 'Profundidad', min: 0, max: 10, d: 3, format: v => (+v).toFixed(1), sec: 'POTENCIA' },
      /* FUENTE: las dos se recuerdan, así que se compara la propia con la de
         fábrica de un clic. */
      { k: 'irf', n: 'Fuente', min: 0, max: 1, d: 0, step: 1, sw: ['FÁBRICA', 'PROPIA'], sinApagado: 1, sec: 'BAFLE',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      /* La de fábrica, por su índice en VAMP_IRS: se automatiza a escalones, y
         cada escalón se funde. En el carril se lee su número y su nombre. */
      { k: 'ir', n: 'IR', min: 0, max: VAMP_N_IRS - 1, d: VAMP_FAB_D, step: 1, sec: 'BAFLE',
        format: v => vampNomIr(v) },
      /* El id del audio de la propia, como la vuelta grabada de ExtInsert:
         escondido, de texto y fuera de los presets (`PRESET_INSTANCIA`). */
      { k: 'irb', n: 'IR propia', d: '', hidden: 1, noauto: 1 },
      /* LARGO rehace la IR: no se automatiza. */
      { k: 'lar', n: 'Largo', min: 10, max: 1000, d: 200, u: ' ms', log: 1, noauto: 1, format: v => Math.round(v) + ' ms', sec: 'BAFLE' },
      { k: 'hp', n: 'Paso alto', min: 20, max: 300, d: 20, u: ' Hz', log: 1, off: 20.5, sec: 'BAFLE' },
      { k: 'lp', n: 'Paso bajo', min: 2000, max: 20000, d: 20000, u: ' Hz', log: 1, sec: 'BAFLE',
        format: v => v >= VAMP_LP_OFF ? 'OFF' : (v / 1000).toFixed(v < 10000 ? 2 : 1) + 'kHz' },
      /* LA SEGUNDA IR. Apagada, de fábrica: no se monta nada. Encenderla o
         apagarla cambia lo que dibuja el panel. */
      { k: 'b', n: 'Segunda IR', min: 0, max: 1, d: 0, step: 1, sw: ['OFF', 'ON'], sec: 'SEGUNDA IR',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'irf2', n: 'Fuente', min: 0, max: 1, d: 0, step: 1, sw: ['FÁBRICA', 'PROPIA'], sinApagado: 1, sec: 'SEGUNDA IR',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      /* De fábrica, la 19 · Pesto Paladin: el mismo Greenback que la 16 con
         un e606 al lado del SM57, que es la mezcla de dos micros de siempre. */
      { k: 'ir2', n: 'IR', min: 0, max: VAMP_N_IRS - 1, d: VAMP_FAB_B, step: 1, sec: 'SEGUNDA IR',
        format: v => vampNomIr(v) },
      { k: 'irb2', n: 'IR propia', d: '', hidden: 1, noauto: 1 },
      { k: 'lar2', n: 'Largo', min: 10, max: 1000, d: 200, u: ' ms', log: 1, noauto: 1, format: v => Math.round(v) + ' ms', sec: 'SEGUNDA IR' },
      /* A/B se lee como el reparto: «70/30» es setenta de A y treinta de B. */
      { k: 'ab', n: 'A/B', min: 0, max: 100, d: 50, sec: 'SEGUNDA IR',
        format: v => Math.round(100 - v) + '/' + Math.round(v) },
      { k: 'ret2', n: 'Retardo B', min: 0, max: 2, d: 0, u: ' ms', sec: 'SEGUNDA IR', format: v => (+v).toFixed(2) + ' ms' },
      { k: 'pol2', n: 'Polaridad B', min: 0, max: 1, d: 0, step: 1, sw: ['NORMAL', 'INVERTIDA'], sec: 'SEGUNDA IR' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 100, d: 100, u: '%', sec: 'SALIDA' },
      { k: 'out', n: 'Salida', min: -24, max: 12, d: 0, u: ' dB', sec: 'SALIDA' }
    ],
    build(ctx, host, dev) {
      const p = {};
      if (dev && dev.params) VAMP_WK.forEach(k => { const v = +dev.params[k]; if (dev.params[k] != null && Number.isFinite(v)) p[k] = v; });
      const node = nuevoWorklet(ctx, 'vamp-proc', {
        numberOfInputs: 1, numberOfOutputs: 2, outputChannelCount: [1, 2],
        channelCount: 2, channelCountMode: 'explicit', processorOptions: { p }
      });
      const offline = typeof ctx.startRendering === 'function';
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      const poner = (prm, v) => { if (listo && !offline) prm.setTargetAtTime(v, ctx.currentTime, 0.01); else prm.value = v; };
      /* LA IR: lo que tiene puesto en vivo —la automatización no toca el
         proyecto— y, por ranura, la clave de lo que suena. Una propia que no
         está suena como la de fábrica hasta que llegue. */
      const viva = { irf: 0, ir: VAMP_FAB_D, irb: '', lar: VAMP_LAR, irf2: 0, ir2: VAMP_FAB_B, irb2: '', lar2: VAMP_LAR };
      const mez = { b: 0, ab: 50, ret2: 0, pol2: 0 };
      if (dev && dev.params) {
        Object.keys(viva).forEach(k => { if (dev.params[k] != null) viva[k] = dev.params[k]; });
        Object.keys(mez).forEach(k => { const v = +dev.params[k]; if (dev.params[k] != null && Number.isFinite(v)) mez[k] = v; });
      }
      const suma = ctx.createGain();
      /* Una ranura: dos convolvers con su fundido y su ganancia de A/B. */
      const ranura = s => {
        const R = { cv: [ctx.createConvolver(), ctx.createConvolver()], gf: [ctx.createGain(), ctx.createGain()], g: ctx.createGain(),
          act: 0, clave: null, fundiendo: false, pendiente: false, falta: false };
        R.cv.forEach((c, i) => { c.normalize = false; R.gf[i].gain.value = i ? 0 : 1; c.connect(R.gf[i]).connect(R.g); });
        R.g.connect(suma);
        R.fuente = () => vampFuente(viva['irf' + s], viva['ir' + s], viva['irb' + s]);
        R.cambiar = deGolpe => {
          const f = R.fuente(), c = f + '|' + Math.round(+viva['lar' + s] || VAMP_LAR);
          R.falta = Math.round(+viva['irf' + s]) === 1 && !!viva['irb' + s] && typeof f === 'number';
          if (c === R.clave) return;
          if (R.fundiendo && !deGolpe) { R.pendiente = true; return; }
          const b = vampIr(ctx, f, +viva['lar' + s] || VAMP_LAR);
          if (!b) return;
          R.clave = c;
          if (deGolpe || offline) { R.cv[R.act].buffer = b; return; }
          const n = 1 - R.act, t = ctx.currentTime + 0.003;
          R.cv[n].buffer = b;
          [[R.gf[n], VAMP_SUBE], [R.gf[R.act], VAMP_BAJA]].forEach(([g, curva]) => {
            g.gain.cancelScheduledValues(t);
            g.gain.setValueCurveAtTime(curva, t, VAMP_FUNDIDO_S);
          });
          R.act = n; R.fundiendo = true;
          setTimeout(() => { R.fundiendo = false; if (R.pendiente) { R.pendiente = false; R.cambiar(false); } }, VAMP_FUNDIDO_S * 1000 + 15);
        };
        return R;
      };
      const A = ranura(''), B = ranura('2');
      A.cv.forEach(c => node.connect(c, 0));
      /* RETARDO B, delante de los convolvers de B. La entrada sólo le llega
         con la segunda encendida (`montarB`). */
      const dl = ctx.createDelay(0.01);
      B.cv.forEach(c => dl.connect(c));
      const retS = v => Math.max(0, Math.min(2, +v || 0)) / 1000;
      dl.delayTime.value = retS(mez.ret2);
      let bMontada = false, bSoltar = 0;
      const bOn = () => Math.round(mez.b) === 1;
      /* A cos θ y B sen θ, con los extremos exactos: a 0, sólo A; a 100,
         sólo B. Apagada, A a 1 y B a 0. */
      const ganancias = () => {
        if (!bOn()) return [1, 0];
        const u = Math.max(0, Math.min(100, mez.ab)) / 100;
        const gA = u <= 0 ? 1 : u >= 1 ? 0 : Math.cos(u * Math.PI / 2), gB = u <= 0 ? 0 : u >= 1 ? 1 : Math.sin(u * Math.PI / 2);
        return [gA, Math.round(mez.pol2) === 1 ? -gB : gB];
      };
      const montarB = () => {
        clearTimeout(bSoltar);
        if (bOn()) {
          /* Recién montada está callada: su IR entra de golpe. Si seguía
             montada —se apagó y se volvió a encender en un momento—, lo que
             haya cambiado mientras se funde como siempre. */
          if (!bMontada) { node.connect(dl, 0); bMontada = true; B.cambiar(true); } else B.cambiar(false);
        } else if (bMontada) {
          /* Apagada, se suelta cuando su ganancia ya ha llegado a cero. */
          const soltar = () => { if (!bOn() && bMontada) { node.disconnect(dl); bMontada = false; } };
          if (offline || !listo) soltar(); else bSoltar = setTimeout(soltar, 120);
        }
      };
      /* Lo que la suma suena de más por parecerse las dos, descontado
         (`vampCompAB`) con las IR que suenan: se rehace al mover A/B, la
         POLARIDAD B o el RETARDO B y al cambiar la IR de una ranura. */
      const ganar = () => {
        const [gA, gB] = ganancias();
        const k = bOn() ? vampCompAB(A.fuente(), +viva.lar || VAMP_LAR, B.fuente(), +viva.lar2 || VAMP_LAR, gA, gB, mez.ret2, ctx.sampleRate) : 1;
        poner(A.g.gain, gA * k); poner(B.g.gain, gB * k);
      };
      const mezclar = () => { montarB(); ganar(); };
      // los dos filtros, cada uno con su vía directa, detrás de la suma
      const via = (tipo, f0, entra) => {
        const f = ctx.createBiquadFilter(); f.type = tipo; f.Q.value = -3.0103; f.frequency.value = f0;
        const dir = ctx.createGain(), fil = ctx.createGain(), sale = ctx.createGain();
        fil.gain.value = 0;
        entra.connect(dir).connect(sale); entra.connect(f).connect(fil).connect(sale);
        return { f, dir, fil, sale, on: false };
      };
      const HP = via('highpass', 20, suma), LP = via('lowpass', 20000, HP.sale);
      const wet = ctx.createGain(), dry = ctx.createGain(), o = ctx.createGain();
      dry.gain.value = 0;
      LP.sale.connect(wet).connect(o);
      node.connect(dry, 1); dry.connect(o);
      const sal = nodoSalida(ctx); o.connect(sal.g);
      const filtro = (F, v, apagado) => {
        if (!apagado) poner(F.f.frequency, Math.min(v, 0.45 * ctx.sampleRate));
        if (apagado !== !F.on) { F.on = !apagado; poner(F.dir.gain, apagado ? 1 : 0); poner(F.fil.gain, apagado ? 0 : 1); }
      };
      const h = { in: node, out: sal.g, node, faltaIr: false };
      const falta = () => { h.faltaIr = A.falta || (bOn() && B.falta); };
      A.cambiar(true);
      mezclar();
      falta();
      h.set = (k, v) => {
        if (k in viva) {
          viva[k] = /^irb/.test(k) ? String(v || '') : +v;
          if (/2$/.test(k)) { if (bOn()) B.cambiar(false); } else A.cambiar(false);
          if (bOn()) ganar();
          falta(); return;
        }
        if (k === 'ret2') { mez.ret2 = +v; poner(dl.delayTime, retS(v)); if (bOn()) ganar(); return; }
        if (k in mez) { mez[k] = +v; mezclar(); falta(); return; }
        if (k === 'hp') filtro(HP, +v, +v <= 20.5);
        else if (k === 'lp') filtro(LP, +v, +v >= VAMP_LP_OFF);
        else if (k === 'mix') { const m = Math.max(0, Math.min(100, +v)) / 100; poner(wet.gain, m); poner(dry.gain, 1 - m); }
        else if (k === 'out') sal.poner(v);
        else if (VAMP_WK.indexOf(k) >= 0) node.port.postMessage({ t: 'p', k, v: +v });
      };
      /* RETARDO B es un AudioParam de verdad: la automatización lo programa
         en rampas, a la muestra. */
      h.param = k => k === 'ret2' ? { p: dl.delayTime, f: retS } : null;
      /* La propia que faltaba al construir, con cada ancla del transporte. */
      h.transporte = () => {
        const antes = A.falta || (bOn() && B.falta);
        if (A.falta) A.cambiar(false);
        if (bOn() && B.falta) B.cambiar(false);
        if (antes && bOn()) ganar();
        falta();
      };
      /* Para las pruebas: los convolvers de cada ranura, sus fundidos, su
         ganancia de A/B y lo que suena; de B, además, su retardo y si está
         montada. */
      h.bafle = { cv: A.cv, gf: A.gf, g: A.g, clave: () => A.clave, act: () => A.act };
      h.bafleB = { cv: B.cv, gf: B.gf, g: B.g, dl, clave: () => B.clave, act: () => B.act, montada: () => bMontada };
      return h;
    }
  },

  /* =========================================================================
     RESONIX · banco de seis peines afinados
     El DSP está en el worklet, con su banner. Aquí se decide la FORMA DE
     TOCARLO, que en un banco de resonadores es la mitad del aparato:

     · SE AFINA POR INTERVALOS, no por frecuencias. Una banda dice «+7» y no
       «659 Hz», así que mover la NOTA transporta el acorde entero y las seis
       bandas siguen guardando la misma relación. Afinar seis frecuencias
       sueltas a un acorde con la calculadora es lo que hace que un banco de
       resonadores se quede sin usar.
     · LOS NÚMEROS ROMANOS son los de un banco de resonadores de toda la vida
       —I es la fundamental— y además caben en el ancho de un mando, que es
       por donde empieza cualquier decisión de panel aquí.
     · SEIS BANDAS EN TRES FILAS Y CUATRO COLUMNAS. Doce mandos apilados piden
       744 px y el techo son 234; en tres filas piden 198. Es la misma cuenta
       que hizo la matriz de modulación de Raids, y la misma respuesta: se
       parte la COLUMNA, no la sección.
     ======================================================================= */
  resonix: { cat: 'rev',
    resumen: 'Banco de resonadores afinados',
    resumenEn: 'Bank of tuned resonators',
    n: 'Resonix', p: resonixParams(),
    layout: [
      /* En dos filas, en columnas como CUERPO para que las filas casen
         (11-nov-2026): Nota y Fino arriba, Ancho debajo. */
      { t: 'AFINACIÓN', sw: ['modo', 'scl'], cols: [['nota', 'ancho'], ['fino']] },
      /* `mando: 30`: tres filas de mandos a tamaño normal piden 241 px y el
         presupuesto son 234. Un alto que no cabe se paga con el TAMAÑO y no
         con la alineación —es la misma cuenta que hizo LeFou con sus tres
         mandos en columna—, y en un mando de intervalo no hace falta
         precisión de décima: los valores son semitonos enteros. */
      { t: 'BANDAS', mando: 30, cols: [['i1', 'i2', 'i3'], ['g1', 'g2', 'g3'], ['i4', 'i5', 'i6'], ['g4', 'g5', 'g6']] },
      { t: 'CUERPO', cols: [['dec', 'amort'], ['mix', 'out']] }
    ],
    build(ctx) { return buildWorkletEstereo(ctx, 'resonix-proc'); }
  },

  /* =========================================================================
     EQDYN · EQ dinámica y compresor multibanda
     El DSP está en el worklet, con su banner. Lo que se decide aquí es CÓMO SE
     ENSEÑAN cuarenta mandos sin salirse de los 234 px de una sección:

     · UNA BANDA CADA VEZ. La barra de conmutadores elige cuál, y las dos
       secciones de debajo son siempre las de esa banda. Cuatro bandas a la
       vista serían treinta y seis mandos y tres pantallas de scroll, que es
       justo lo que la regla de la casa prohíbe. El precio es un clic para
       cambiar de banda; la alternativa era un panel que no se ve entero.
     · `banda` NO ES UN PARÁMETRO DE SONIDO: es qué banda se está mirando. Va
       en la ficha igual que los demás —para que la guarde el proyecto y el
       panel vuelva donde estaba— pero `set()` no la manda al worklet.
     · LOS RÓTULOS CAMBIAN CON EL MODO, no sólo los mandos. En MULTIBANDA la
       FRECUENCIA es un CORTE y el RANGO es un NIVEL: son dos cosas distintas
       con el mismo mando detrás, y llamarlas igual sería mentir en el panel.
       Para eso la ficha declara `defs`, que es a los rótulos lo que `layout`
       es a la disposición.
     ======================================================================= */
  eqdyn: { cat: 'eq',
    resumen: 'EQ dinámica y compresor multibanda',
    resumenEn: 'Dynamic EQ and multiband compressor',
    n: 'EQDyn', p: eqdynParams(),
    /* Un mando que no hace nada en el modo puesto NO SE ENSEÑA: en MULTIBANDA
       la anchura no existe —el corte es un Linkwitz-Riley fijo— y la banda 1
       no tiene frecuencia, porque empieza en cero. Y la FORMA sólo la tienen
       la primera y la última: un estante en mitad del espectro no es nada. */
    layout: dev => {
      const multi = +dev.params.modo > 0.5;
      const i = Math.max(1, Math.min(4, Math.round(+dev.params.banda || 0) + 1));
      const k = s => s + i;
      const estante = !multi && (i === 1 || i === 4);
      const fila = multi ? (i === 1 ? [k('g')] : [k('f'), k('g')])
        : [k('f'), k('q'), k('g')];
      return [
        /* LA CURVA, al pie de BANDA: debajo de una sola fila de mandos cabe
           entera —la sección pedía 123 px de los 234— y es la única sección
           ancha y con sitio. Arriba empujaría los mandos y dejarían de
           arrancar a la altura de los de al lado. El ancho es FIJO y cubre el
           de la fila más ancha, así que el panel deja de encoger y crecer al
           cambiar de banda. `dib` le dice a `lefoVisores` qué dibujante usa,
           porque este dispositivo tiene dos lienzos y `VISORES` es por tipo. */
        { t: 'BANDA', sw: estante ? ['modo', 'banda', k('tipo')] : ['modo', 'banda'], rows: [fila],
          visor: { w: 204, h: 96, dib: 'eqdynCurva' } },
        /* El medidor AL LADO y no encima: encima empuja la primera fila de
           mandos 130 px y las tres secciones dejan de arrancar a la misma
           altura. Es la regla que ya costó una tarde en Surgeon.
           Y por eso los cuatro mandos van en COLUMNAS y no en filas: `lado`
           cuelga el lienzo de la fila de columnas, que es la única que existe
           como fila; con `rows` el lienzo se va al pie de la sección y suma su
           alto al de los mandos en vez de compartirlo. Medido antes de
           cambiarlo: 324 px pedidos contra los 234 del presupuesto. */
        { t: multi ? 'COMPRESOR' : 'DINÁMICA', sw: [k('on')],
          visor: { lado: 1, w: 132, h: 124 },
          cols: [[k('th'), k('rat')], [k('atk'), k('rel')]] },
        { t: 'SALIDA', sw: ['spec'], cols: [['mix', 'out']] }
      ];
    },
    defs: (dev, ds) => {
      if (+dev.params.modo < 0.5) return ds;
      return ds.map(d => /^f[1-4]$/.test(d.k) ? Object.assign({}, d, { n: 'Corte' })
        : /^g[1-4]$/.test(d.k) ? Object.assign({}, d, { n: 'Nivel' }) : d);
    },
    build(ctx) {
      const nodo = nuevoWorklet(ctx, 'eqdyn-proc', WK_ESTEREO);
      const h = {
        in: nodo, out: nodo, node: nodo, red: [0, 0, 0, 0],
        /* TODO POR MENSAJE, sin un solo AudioParam, como el Compress. Aquí no
           hay ningún mando que se dibuje como una rampa: un umbral se pone, no
           se barre. Y cuarenta AudioParams costarían cuarenta nodos de
           automatización para no ganar nada.
           `banda` cruza como los demás. Había aquí una línea que la filtraba y
           se quitó el 19-sep-2026: no se podía romper —el worklet no la lee,
           así que quitarla no cambiaba ni una muestra— y una línea que no se
           puede romper no es prudencia, es adorno. Lo que protege de verdad
           que el selector sea sólo del panel es que el DSP trabaje SIEMPRE con
           las cuatro bandas, y eso sí lo mide `probar_eqdyn`. */
        set(k, v) { nodo.port.postMessage({ t: 'p', k, v: +v }); }
      };
      nodo.port.onmessage = e => { if (e.data && e.data.red) h.red = e.data.red; };
      return h;
    }
  },

  /* =========================================================================
     BEATFLUX · el primer dispositivo que sabe donde cae el compas
     El DSP esta en el worklet, con su banner. Lo que se decide aqui es el
     REPARTO de parametros, y no es cosmetico:
     · PUERTA y PROBABILIDAD son AudioParams porque son los dos que se
       automatizan de verdad —una puerta que se cierra a lo largo de un compas,
       una probabilidad que sube hacia el estribillo— y por AudioParam las
       rampas salen exactas en vez de escalonarse a 200 Hz.
     · DIVISION, REPETICIONES, TONO, SENTIDO y SEMILLA van por mensaje: son
       elecciones, no rampas, y un AudioParam las interpolaria al cambiarlas —
       una division interpolada entre 1/8 y 1/16 no es ninguna division.
     · MEZCLA vive en REPETICION y no en una seccion de salida propia porque
       aqui no es un mando de gusto: a cero no repite NADA. Es el mando que
       apaga el efecto sin quitarlo de la cadena.
     ======================================================================= */
  bflux: { cat: 'eco',
    resumen: 'Repetidor de compás',
    resumenEn: 'Beat repeater',
    n: 'BeatFlux', p: [
      { k: 'div', n: 'División', min: 0, max: 7, d: 5, step: 1, sw: BF_NOM, sec: 'RANURA' },
      { k: 'rep', n: 'Repeticiones', min: 2, max: 16, d: 4, step: 1, sec: 'RANURA' },
      { k: 'gate', n: 'Puerta', min: 5, max: 100, d: 100, u: ' %', sec: 'RANURA' },
      { k: 'desp', n: 'Desplazar', min: 0, max: 15, d: 0, step: 1, sec: 'RANURA',
        format: v => Math.round(v) ? Math.round(v) + '/16' : '0' },
      { k: 'grv', n: 'Groove', min: 0, max: 1, d: 0, step: 1, sw: ['RECTO', 'AL GROOVE'], sec: 'RANURA' },
      { k: 'prob', n: 'Probabilidad', min: 0, max: 100, d: 20, u: ' %', sec: 'AZAR' },
      { k: 'sem', n: 'Semilla', min: 1, max: 99, d: 1, step: 1, sec: 'AZAR' },
      { k: 'rev', n: 'Sentido', min: 0, max: 1, d: 0, step: 1, sw: ['ADELANTE', 'AL REVÉS'], sec: 'REPETICIÓN' },
      { k: 'pitch', n: 'Tono', min: -12, max: 12, d: 0, step: 1, u: ' st', sec: 'REPETICIÓN' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'REPETICIÓN' }],
    layout: [
      { t: 'RANURA', sw: ['div', 'grv'], cols: [['rep', 'gate'], ['desp']] },
      { t: 'AZAR', cols: [['prob', 'sem']] },
      { t: 'REPETICIÓN', sw: ['rev'], cols: [['pitch', 'mix']] }
    ],
    build(ctx) {
      const nodo = nuevoWorklet(ctx, 'bflux-proc', WK_ESTEREO);
      const pr = k => nodo.parameters.get(k);
      const PUERTO = { div: 1, rep: 1, pitch: 1, rev: 1, sem: 1, grv: 1, desp: 1 };
      /* LOS MANDOS NO SALTAN, como en WS01/W: lo que pone el motor al montar
         va de golpe y, después, cada paso del mando llega deslizándose con 5 ms
         de constante de tiempo. Arrastrar la MEZCLA a golpe de `value` hacía un
         escalón por paso y se oía. La PUERTA y la PROBABILIDAD se leen una vez
         por bloque y no chasquean, pero van por el mismo camino. */
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      return {
        in: nodo, out: nodo, node: nodo,
        /* DECLARAR `transporte` ES TODO. El motor reparte el ancla a quien la
           declare, igual que reparte el tempo a quien declare `retune`; quien
           no la declare no se entera de que existe. */
        transporte(a) { nodo.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on, gd: a.gd || 0, gp: a.gp || 0.25 }); },
        param(k) { return PUERTO[k] ? null : { p: pr(k), lin: true }; },
        set(k, v) {
          if (PUERTO[k]) nodo.port.postMessage({ t: 'p', k, v: +v });
          else if (!listo) pr(k).value = +v;
          else pr(k).setTargetAtTime(+v, ctx.currentTime, 0.005);
        }
      };
    }
  },

  /* =========================================================================
     GLITCHELER · el búfer roto
     El DSP está en el worklet, con su banner. Lo que se decide aquí:
     · MEZCLA es el único AudioParam: es el mando que se barre —la entrada y
       la salida del efecto en un compás— y por AudioParam la rampa sale
       exacta. Todo lo demás son elecciones que se leen en el borde de una
       ranura o de un trozo, y van por el puerto.
     · Los mandos nacen en `processorOptions`: el primer bloque ya sale con
       TIEMPO, REPETICIONES y CORROMPER guardados y no con los de fábrica.
     · MACRO y MICRO enseñan cada uno lo suyo (`layout` función del
       dispositivo, y `hook` que repinta): TORCER y ROMPER no hacen nada en
       MICRO, ni VARISPEED, TROZO, SILENCIO y SENTIDO en MACRO.
     · De fábrica NO CAMBIA EL SONIDO: REPETICIONES en 1, TORCER, ROMPER y
       CORROMPER a cero. Es la regla de la casa.
     ======================================================================= */
  glitch: { cat: 'dist',
    resumen: 'Búfer roto: tartamudeos, reversos y cortes',
    resumenEn: 'Broken buffer: stutters, reverses and dropouts',
    n: 'Glitcheler', p: [
      { k: 'div', n: 'Tiempo', min: 0, max: 11, d: 4, step: 1, sec: 'TIEMPO',
        format: v => GL_NOM[Math.max(0, Math.min(11, Math.round(+v) || 0))] },
      { k: 'rep', n: 'Repeticiones', min: 1, max: 16, d: 1, step: 1, sec: 'TIEMPO' },
      { k: 'cuant', n: 'Cuantizar', min: 0, max: 100, d: 100, u: ' %', sec: 'TIEMPO' },
      { k: 'win', n: 'Ventana', min: 0, max: 50, d: 2, u: ' %', sec: 'TIEMPO' },
      { k: 'frz', n: 'Congelar', min: 0, max: 1, d: 0, step: 1, sw: ['GRABA', 'CONGELADO'], sec: 'TIEMPO' },
      { k: 'prob', n: 'Probabilidad', min: 0, max: 100, d: 100, u: ' %', sec: 'AZAR' },
      { k: 'sem', n: 'Semilla', min: 1, max: 99, d: 1, step: 1, sec: 'AZAR' },
      { k: 'dv', n: 'Déjà vu', min: 0, max: 100, d: 0, u: ' %', sec: 'AZAR' },
      { k: 'dvl', n: 'Bucle', min: 1, max: 16, d: 8, step: 1, sec: 'AZAR' },
      { k: 'modo', n: 'Modo', min: 0, max: 1, d: 0, step: 1, sw: ['MACRO', 'MICRO'], sinApagado: 1, sec: 'MACRO',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'bend', n: 'Torcer', min: 0, max: 100, d: 0, u: ' %', sec: 'MACRO' },
      { k: 'brk', n: 'Romper', min: 0, max: 100, d: 0, u: ' %', sec: 'MACRO' },
      { k: 'vari', n: 'Varispeed', min: -36, max: 36, d: 0, step: 1, u: ' st', sec: 'MICRO' },
      { k: 'trav', n: 'Trozo', min: 0, max: 100, d: 0, u: ' %', sec: 'MICRO' },
      { k: 'sil', n: 'Silencio', min: 0, max: 90, d: 0, u: ' %', sec: 'MICRO' },
      { k: 'rev', n: 'Sentido', min: 0, max: 1, d: 0, step: 1, sw: ['ADELANTE', 'AL REVÉS'], sec: 'MICRO' },
      { k: 'rat', n: 'Golpes', min: 1, max: 4, d: 1, step: 1, sec: 'MACRO' },
      { k: 'tono', n: 'Tono', min: -12, max: 12, d: 0, step: 1, u: ' st', sec: 'MACRO' },
      /* `hook`: el tipo cambia lo que dice CANTIDAD, que se pinta con su
         formato; sin repintar, el mando seguiría hablando del tipo de antes. */
      { k: 'cor', n: 'Corromper', min: 0, max: 4, d: 0, step: 1, sw: GL_COR, sinApagado: 1, sec: 'CORROMPER',
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'corA', n: 'Cantidad', min: -100, max: 100, d: 0, sec: 'CORROMPER',
        format: v => (+v > 0.5 ? '+' : '') + Math.round(+v) + ' %' },
      /* No depende del tipo de CORROMPER: reparte los glitches por el estéreo. */
      { k: 'disp', n: 'Dispersión', min: 0, max: 100, d: 0, u: ' %', sec: 'CORROMPER' },
      { k: 'mix', n: 'Mezcla', min: 0, max: 1, d: 1, sec: 'SALIDA' },
      { k: 'anch', n: 'Anchura', min: 0, max: 200, d: 100, u: ' %', sec: 'SALIDA' },
      { k: 'estm', n: 'Estéreo', min: 0, max: 1, d: 0, step: 1, sw: ['COMPARTIDO', 'ÚNICO'], sec: 'SALIDA' }
    ],
    /* El visor al lado de los mandos de TIEMPO, como en Maxim. El dado de
       AZAR va en la barra de arriba, la que las demás secciones usan para sus
       conmutadores: así sus mandos caen a la misma altura. */
    layout: dev => {
      const micro = +dev.params.modo > 0.5, tipo = Math.round(+dev.params.cor) || 0;
      return [
        { t: 'TIEMPO', sw: ['frz'], visor: { lado: 1, w: 200, h: 124 }, cols: [['div', 'rep'], ['cuant', 'win']] },
        { t: 'AZAR', botones: [{ t: 'Tirar',
          h: 'Otra semilla: otro patrón de azar, igual de fijo. Los mandos no se tocan.',
          fn: () => glDado(dev) }], cols: [['prob', 'sem'], ['dv', 'dvl']] },
        micro
          ? { t: 'MICRO', sw: ['modo', 'rev'], cols: [['vari', 'trav'], ['sil', 'rat'], ['tono']] }
          : { t: 'MACRO', sw: ['modo'], cols: [['bend', 'brk'], ['rat', 'tono']] },
        { t: 'CORROMPER', sw: ['cor'], cols: [[['corA', null, { format: v => glCantidad(tipo, v) }], 'disp']] },
        { t: 'SALIDA', sw: ['estm'], cols: [['mix', 'anch']] }
      ];
    },
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.glitch.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      p0.bpm = host && host.bpm ? host.bpm() : 120;
      const nodo = nuevoWorklet(ctx, 'glitch-proc', Object.assign({ processorOptions: { p: p0 } }, WK_ESTEREO));
      const mix = nodo.parameters.get('mix');
      mix.value = p0.mix;
      /* La MEZCLA no salta, como en BeatFlux: de golpe al montar y, después,
         deslizándose 5 ms. */
      let listo = false;
      Promise.resolve().then(() => { listo = true; });
      const h = {
        in: nodo, out: nodo, node: nodo,
        /* Declarar `transporte` es lo que hace que el motor le mande el ancla. */
        transporte(a) { nodo.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on }); },
        /* Y `retune`, el tempo: es el que usa su reloj con el transporte parado. */
        retune() { nodo.port.postMessage({ t: 'p', k: 'bpm', v: host && host.bpm ? host.bpm() : 120 }); },
        param(k) { return k === 'mix' ? { p: mix, lin: true } : null; },
        set(k, v) {
          if (k !== 'mix') { nodo.port.postMessage({ t: 'p', k, v: +v }); return; }
          if (!listo) mix.value = +v; else mix.setTargetAtTime(+v, ctx.currentTime, 0.005);
        }
      };
      /* Lo que se pinta: un pico por cada 512 muestras grabadas, en un anillo
         de GL_PK —más de un minuto a 96 kHz—, y el estado de la ranura. Los
         picos sólo entran si el búfer avanzó: congelado no graba, y si
         entraran los ceros la onda se correría sin moverse el búfer. */
      h.pk = new Float32Array(2 * GL_PK); h.ipk = 0; h.est = new Float64Array(12); h.hay = false;
      nodo.port.onmessage = e => {
        const v = e.data;
        if (!v || v.length !== 16) return;
        const nuevos = Math.max(0, Math.min(2, Math.round((v[0] - h.est[0]) / 512)));
        for (let j = 2 - nuevos; j < 2; j++) {
          h.pk[2 * h.ipk] = v[12 + 2 * j]; h.pk[2 * h.ipk + 1] = v[13 + 2 * j]; h.ipk = (h.ipk + 1) % GL_PK;
        }
        for (let j = 0; j < 12; j++) h.est[j] = v[j];
        h.hay = true;
      };
      return h;
    }
  },
  /* ---- LEFO ---- */
  lefo: {
    resumen: 'LFO de ocho formas',
    resumenEn: 'Eight-shape LFO',
    /* `fam` es lo unico que hace de un efecto un MODULADOR: no toca la senal,
       solo mueve mandos. Vive en `DEVICES` como cualquier otro porque la cadena
       de audio es la unica que existe en todas las pistas. */
    n: 'LeFou', fam: 'mod', p: lefoParams(),
    /* El panel cambia segun la sincronia: con LIBRE manda el mando de
       Frecuencia y con AL TEMPO el desplegable de Division, y ensenar los dos
       a la vez seria ensenar un control que no hace nada. `layout` puede ser
       una funcion del dispositivo, asi que no hace falta nada nuevo. */
    layout: dev => [
      /* Los tres mandos en COLUMNA y el visor a su lado, que es lo que le da
         sitio para ser grande. El desplegable se queda en su renglon —es lo que
         hace que el primer mando de FORMA caiga a la altura del de VELOCIDAD— y
         lo que paga el alto es el TAMANO del mando: tres apilados a 36 px no
         caben en los 234 de la regla y a 32 si. */
      { t: 'FORMA', elige: { k: 'forma', opts: () => LEFO_FORMAS.map((n, i) => [i, n]) },
        visor: { lado: 1 }, mando: 30, cols: [['sim', 'suave', 'gli']] },
      /* `swAbajo`: la barra va DEBAJO de los mandos en vez de encima, y con eso
         NINGUNA seccion del panel reserva ya el hueco de la barra —son 28 px, y
         son los que le faltaban a FORMA—. Se elige `swAbajo` y no `swDer`
         porque colgarla de la fila ensanchaba VELOCIDAD 150 px: los dos
         rotulos son largos. Debajo no cuesta ancho y esta seccion tiene alto de
         sobra. */
      (+dev.params.sync > 0.5)
        ? { t: 'VELOCIDAD', sw: ['sync', 'disp'], swAbajo: 1,
            elige: { k: 'div', opts: () => LEFO_DIVN.map((n, i) => [i, n]) }, rows: [['fase']] }
        : { t: 'VELOCIDAD', sw: ['sync', 'disp'], swAbajo: 1, rows: [['rate', 'fase']] },
      /* Las ocho en UN bloque de dos columnas por cuatro filas, como la
         matriz de Raids y a petición de Lord Labsubs. Caben porque una sección
         de sólo modulación no reserva los huecos de alineación: 234 px
         justos. */
      { t: 'DESTINOS', rutas: { n: LEFO_RUTAS, cols: 2 } }
    ],
    build(ctx, host, dev) {
      /* Paso directo. Un Lefo no toca la senal: lo que hace es de control, y
         meterle un worklet por el que no pasa nada seria pagar un salto de
         hilo por canal para multiplicar por uno. */
      const g = ctx.createGain(); g.gain.value = 1;
      return {
        in: g, out: g,
        /* Solo las RUTAS obligan a recompilar la lista de vias. El resto de los
           mandos los lee `aplicarMods` del propio dispositivo en cada tic, asi
           que moverlos no tiene que tirar nada — y tirarlo, ademas, devolveria
           cada destino a su reposo sesenta veces por segundo mientras se
           arrastra un mando. */
        set(k) { if (host && host.modOlvidar && /^r[1-8][da]$/.test(k)) host.modOlvidar(); }
      };
    }
  },

  /* ---- PEAKMOD ----
     La misma forma que LeFou: una sección con el modulador —su desplegable,
     su visor y sus cuatro mandos, con el nombre y las unidades que les pone
     cada uno—, otra con el reloj y las ocho rutas. Con el reloj LIBRE no hay
     puerta, así que tampoco División: un mando que no hace nada no se
     enseña. */
  peakmod: {
    resumen: 'Los moduladores de MI Peaks',
    resumenEn: 'The modulators of MI Peaks',
    n: 'PeakMod', fam: 'mod', p: pmxParams(),
    layout: dev => {
      const t = pmxTipo(dev.params);
      const m = q => ['m' + q, t.p[q - 1], { format: PMX_FMT[t.f[q - 1]] }];
      return [
        { t: 'MODULADOR', selBarra: 1, elige: { k: 'tipo', opts: () => PMX_ORDEN.map(i => [i, T(PMX_TIPOS[i].n), PMX_TIPOS[i].g]) },
          visor: { lado: 1 }, cols: [[m(1), m(2)], [m(3), m(4)]] },
        (+dev.params.reloj > 0.5)
          ? { t: 'RELOJ', sw: ['reloj'], swAbajo: 1, selBarra: 1,
              elige: { k: 'div', opts: () => LEFO_DIVN.map((n, i) => [i, n]) }, rows: [t.puerta ? ['puerta', 'suave'] : ['suave']] }
          : { t: 'RELOJ', sw: ['reloj'], swAbajo: 1, selBarra: 1, rows: [['suave']] },
        { t: 'DESTINOS', rutas: { n: LEFO_RUTAS, cols: 2 } }
      ];
    },
    build(ctx, host, dev) {
      /* Paso directo, como LeFou: un modulador no toca la señal. */
      const g = ctx.createGain(); g.gain.value = 1;
      return {
        in: g, out: g,
        set(k) { if (host && host.modOlvidar && /^r[1-8][da]$/.test(k)) host.modOlvidar(); }
      };
    }
  },

  /* ---- MODMAX ---- */
  modmax: {
    resumen: 'Secuenciador de modulación en rejilla de 4×4',
    resumenEn: 'Modulation sequencer on a 4×4 grid',
    n: 'ModMax', fam: 'mod', p: mmParams(),
    layout: dev => [
      { t: 'PASOS', pasos: { n: MM_PASOS, cols: 4 } },
      { t: 'SECUENCIA',
        elige: { k: 'div', opts: () => LEFO_DIVN.map((n, i) => [i, n]) },
        rows: [['pasos', 'glide']], sw: ['dir'], swAbajo: 1,
        botones: [{ t: 'Random', ico: MM_DADO,
          h: 'Sortea el valor de los dieciséis mandos y cuáles quedan encendidos. La longitud no se toca.',
          fn: () => { mmRandom(dev); renderChain(); } }] },
      { t: 'DESTINOS', rutas: { n: LEFO_RUTAS, cols: 2 } }
    ],
    build(ctx, host, dev) {
      /* Paso directo, igual que LeFou: un modulador no toca la senal. */
      const g = ctx.createGain(); g.gain.value = 1;
      return {
        in: g, out: g,
        set(k) { if (host && host.modOlvidar && /^r[1-8][da]$/.test(k)) host.modOlvidar(); }
      };
    }
  },

  /* ---- STEPPER ----
     El secuenciador que se dibuja (ver el banner STEPPER). PASOS es un
     `propio` —la rejilla— y `bloque`: no reserva el renglón del desplegable de
     SECUENCIA, porque no tiene mandos que alinear con los de al lado y cada
     píxel de alto es una fila más ancha. La DIRECCIÓN va DEBAJO de los mandos
     con el dado al lado: arriba empujaría la fila de Pasos y Glide. */
  stepper: {
    resumen: 'Secuenciador de modulación que se dibuja',
    resumenEn: 'Modulation sequencer you draw',
    n: 'Stepper', fam: 'mod', p: stParams(),
    layout: dev => [
      { t: 'PASOS', propio: stRejilla, bloque: 1 },
      { t: 'SECUENCIA',
        elige: { k: 'div', opts: () => LEFO_DIVN.map((n, i) => [i, n]) },
        rows: [['pasos', 'glide']], sw: ['dir'], swAbajo: 1,
        botones: [{ t: 'Random', ico: MM_DADO,
          h: 'Sortea la fila de los dieciséis pasos. No toca la longitud, la dirección ni la división.',
          fn: () => { stRandom(dev); renderChain(); } }] },
      { t: 'DESTINOS', rutas: { n: LEFO_RUTAS, cols: 2 } }
    ],
    build(ctx, host, dev) {
      /* Paso directo, como LeFou y ModMax: un modulador no toca la señal. */
      const g = ctx.createGain(); g.gain.value = 1;
      return {
        in: g, out: g,
        set(k) { if (host && host.modOlvidar && /^r[1-8][da]$/.test(k)) host.modOlvidar(); }
      };
    }
  },

  /* ---- KNOBIONE ----
     El mando grande y sus dieciséis ranuras (ver el banner KNOBIONE). El
     mando es un `propio` —`makeKnob` a 140 px, con todo lo del mando de
     siempre: doble clic al centro, teclado, mapeo, carril—; las ranuras, las
     rutas de LeFou en cuatro filas de cuatro, que es la medida de la matriz de
     Raids y caben en sus 234 px. */
  knobione: {
    resumen: 'Un mando grande que mueve dieciséis',
    resumenEn: 'One big knob that moves sixteen',
    n: 'KnobiOne', fam: 'mod', rutasN: KO_SLOTS, p: koParams(),
    layout: () => [
      { t: 'MANDO', propio: koGranMando },
      { t: 'DESTINOS', rutas: { n: KO_SLOTS, cols: 4 } }
    ],
    build(ctx, host, dev) {
      /* Paso directo, como los demás moduladores: no toca la señal. */
      const g = ctx.createGain(); g.gain.value = 1;
      /* Sólo el asa del contexto VIVO apunta el valor del mando: la de una
         exportación recibe los `set()` de su plan y pisaría lo que suena. */
      const vivo = !esFueraDeLinea(ctx);
      if (vivo) KO_VIVO.set(dev.id, +dev.params.k || 0);
      return {
        in: g, out: g,
        set(k, v) {
          if (k === 'k') { if (vivo) KO_VIVO.set(dev.id, clamp(+v || 0, -1, 1)); return; }
          if (host && host.modOlvidar && /^r\d+[da]$/.test(k)) host.modOlvidar();
        }
      };
    }
  },

  /* ---- DATAMOD ----
     Los datos del mundo real (ver el banner DATAMOD). FUENTE y CANALES son
     piezas propias; TIEMPO enseña sólo lo que vale en el modo puesto —EN
     DIRECTO no hay Largo, Inicio, Tramo ni Vuelta—; MODULACIÓN son las rutas
     de LeFou con la fuente de la matriz de Raids delante. */
  datamod: {
    resumen: 'Modula con datos del mundo real',
    resumenEn: 'Modulates with real-world data',
    n: 'DataMod', fam: 'mod', p: dmParams(),
    layout: dev => [
      { t: 'FUENTE', propio: dmPanelFuente, bloque: 1, sw: ['modo'], swAbajo: 1,
        botones: [{ t: 'Actualizar', h: 'Vuelve a pedir los datos ahora.', fn: () => { dmActualizar(dev, true); } }] },
      { t: 'CANALES', propio: dmPanelCanales, bloque: 1 },
      Math.round(+dev.params.modo || 0) === 1
        ? { t: 'TIEMPO', cols: [['umbral'], ['caida']] }
        : { t: 'TIEMPO', cols: [['largo', 'tramo'], ['ini', 'umbral'], ['caida']], sw: ['bucle'], swAbajo: 1 },
      { t: 'MODULACIÓN', rutas: { n: DM_RUTAS, cols: 2 } }
    ],
    build(ctx, host, dev) {
      /* Paso directo, como los demás moduladores. Sólo el contexto VIVO
         arranca la red: una exportación lee la instantánea. */
      const g = ctx.createGain(); g.gain.value = 1;
      const vivo = !esFueraDeLinea(ctx);
      if (vivo) dmArrancar();
      return {
        in: g, out: g,
        set(k) {
          if (vivo && /^(fuente|lugar|modo)$/.test(k)) dmActualizar(dev, true);
          if (host && host.modOlvidar && /^r\d+[da]$/.test(k)) host.modOlvidar();
        }
      };
    }
  },

  /* ---- RANDOMER ----
     Un dado para los mandos de otro dispositivo (ver el banner RANDOMER,
     delante de esta tabla). `sinVia`: no corre, así que `compilarMods` no le
     abre vía. Los dos mandos llevan `noauto`: el dado actúa al pulsarlo, y un
     carril que moviera el destino o la cantidad no haría nada audible. */
  randomer: {
    resumen: 'Sortea los mandos de otro dispositivo',
    resumenEn: 'Randomises another device\'s knobs',
    n: 'Randomer', fam: 'mod', sinVia: 1,
    p: [
      { k: 'dest', n: 'Dispositivo', d: '', noauto: 1 },
      { k: 'cant', n: 'Cantidad', min: 0, max: 100, d: 25, step: 1, u: ' %', noauto: 1 }
    ],
    layout: () => [{ t: 'AZAR', propio: rndPanel }],
    build(ctx) {
      /* Paso directo: no toca la señal. */
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- LOOPAI ----
     Un loop de audio por texto (ver el banner LOOPAI, delante de esta tabla).
     El primero de la familia GENERADORES: no toca la señal ni mueve mandos,
     crea clips en su pista. Nada suyo se automatiza —`noauto`—: actúa al
     pulsar Generar, y un carril que moviera los compases no haría nada. */
  loopai: {
    resumen: 'Loops de audio a partir de un texto',
    resumenEn: 'Audio loops from a text prompt',
    n: 'Loop Kreaitor', fam: 'gen',
    p: [
      { k: 'desc', n: 'Descripción', d: '', noauto: 1 },
      { k: 'comp', n: 'Compases', min: 0, max: 3, d: 2, step: 1, sw: ['1 COMPÁS', '2 COMPASES', '4 COMPASES', '8 COMPASES'], sinApagado: 1, noauto: 1 },
      { k: 'conT', n: 'Tempo en el prompt', min: 0, max: 1, d: 1, step: 1, sw: ['SIN TEMPO', 'CON TEMPO'], noauto: 1 },
      { k: 'conE', n: 'Escala en el prompt', min: 0, max: 1, d: 1, step: 1, sw: ['SIN ESCALA', 'CON ESCALA'], noauto: 1 },
      { k: 'tono', n: 'Tónica', min: 0, max: 1, d: 0, step: 1, sw: ['TRANSPORTAR', 'TAL CUAL'], sinApagado: 1, noauto: 1 },
      /* El modelo: Small corre en el navegador o en el Mac; Medium, sólo en
         Loop Kreaitor para Mac (10-oct-2026). */
      { k: 'mod', n: 'Modelo', min: 0, max: 1, d: 0, step: 1, sw: ['SMALL', 'MEDIUM'], sinApagado: 1, noauto: 1 },
      /* El ESTILO —un LoRA entrenado en Underfit, por su id en Loop Kreaitor para
         Mac— y su FUERZA: 0 es el Medium de siempre, 100 % el estilo tal cual,
         y por encima lo exagera. Sólo con MEDIUM en el Mac (10-oct-2026). */
      { k: 'est', n: 'Estilo', d: '', noauto: 1 },
      { k: 'fza', n: 'Fuerza', min: 0, max: 1.5, d: 1, step: 0.01, noauto: 1, format: v => Math.round(v * 100) + ' %' }
    ],
    layout: () => [{ t: 'PETICIÓN', propio: laiPanelPeticion }, { t: 'RESULTADO', propio: laiPanelResultado }, { t: 'MOTOR', propio: laiPanelMotor }, { t: 'ESTILO', propio: laiPanelEstilo }],
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- RIPPER ----
     El troceador (ver el banner RIPPER, delante de esta tabla). Generador como
     Loop Kreaitor: no toca la señal y nada suyo se automatiza. Los cuatro mandos de
     los cortes son los de Trashpler, con sus nombres y sus valores, porque se
     le copian. */
  ripper: {
    resumen: 'Trocea un clip de audio por sus golpes',
    resumenEn: 'Slices an audio clip at its hits',
    n: 'Ripper', fam: 'gen',
    p: [
      { k: 'tModo', n: 'Trocear', min: 0, max: 1, d: 0, step: 1, sw: ['GOLPES', 'REJILLA'], sinApagado: 1, noauto: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'tSens', n: 'Sensibilidad', min: 0, max: 100, d: 50, u: ' %', noauto: 1 },
      { k: 'tDiv', n: 'Divisiones', min: 0, max: 3, d: 2, step: 1, noauto: 1, format: v => String(SMP_DIVS_UI[Math.max(0, Math.min(3, Math.round(v)))]) },
      { k: 'tRep', n: 'Disparo', min: 0, max: 1, d: 0, step: 1, sw: ['UNA VEZ', 'PUERTA'], sinApagado: 1, noauto: 1 },
      { k: 'mez', n: 'Remezcla', min: 0, max: 100, d: 0, u: ' %', noauto: 1 },
      { k: 'dst', n: 'Destino', d: '', noauto: 1 }
    ],
    layout: dev => [
      { t: 'TROZOS', sw: ['tModo', 'tRep'], propio: ripVisor, propioLado: 1,
        cols: [[Math.round(+dev.params.tModo || 0) === 1 ? 'tDiv' : 'tSens', 'mez']] },
      { t: 'DESTINO', propio: ripPanelDestino }
    ],
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- TONGEN ----
     Señales de prueba, en vivo y volcadas a clip (ver el banner TONGEN,
     delante de esta tabla). El único Generador que toca la señal. El TIPO es
     índice de proyecto: uno nuevo va AL FINAL de `TG_TIPOS`. */
  tongen: {
    resumen: 'Señales de prueba: ruidos, ondas, barridos…',
    resumenEn: 'Test signals: noises, waves, sweeps…',
    n: 'TonGen', fam: 'gen',
    p: [
      { k: 'tipo', n: 'Señal', min: 0, max: 11, d: 1, step: 1, sw: TG_TIPOS,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'f', n: 'Frecuencia', min: 20, max: 20000, d: 1000, log: 1, format: v => tgFrec(v) },
      { k: 'pw', n: 'Anchura', min: 5, max: 95, d: 50, u: ' %' },
      { k: 'den', n: 'Densidad', min: 0.5, max: 5000, d: 20, log: 1, u: ' /s' },
      { k: 'tasa', n: 'Cadencia', min: 0.25, max: 1000, d: 2, log: 1, u: ' Hz' },
      { k: 'f1', n: 'Desde', min: 20, max: 20000, d: 40, log: 1, format: v => tgFrec(v) },
      { k: 'f2', n: 'Hasta', min: 20, max: 20000, d: 12000, log: 1, format: v => tgFrec(v) },
      { k: 'curva', n: 'Curva', min: 0, max: 1, d: 1, step: 1, sw: ['LINEAL', 'LOG'], sinApagado: 1 },
      { k: 'sinc', n: 'Duración en', min: 0, max: 1, d: 1, step: 1, sw: ['SEGUNDOS', 'COMPASES'], sinApagado: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'seg', n: 'Duración', min: 0.1, max: 120, d: 4, log: 1, u: ' s' },
      { k: 'cmp', n: 'Compases', min: 0, max: 4, d: 2, step: 1, format: v => String(TG_CMP_N[clamp(Math.round(v), 0, 4)]) },
      { k: 'est', n: 'Canales', min: 0, max: 1, d: 0, step: 1, sw: ['MONO', 'ESTÉREO'], sinApagado: 1 },
      { k: 'niv', n: 'Nivel', min: -60, max: 0, d: -24, u: ' dBFS' },
      { k: 'ent', n: 'Entrada', min: 0, max: 1, d: 0, step: 1, sw: ['SUMAR', 'SUSTITUIR'], sinApagado: 1 },
      { k: 'cuando', n: 'Suena', min: 0, max: 1, d: 0, step: 1, sw: ['SIEMPRE', 'AL REPRODUCIR'], sinApagado: 1 },
      { k: 'vcmp', n: 'Compases a volcar', min: 0, max: 5, d: 2, step: 1, noauto: 1, format: v => String(TG_VCMP[clamp(Math.round(v), 0, 5)]) }
    ],
    layout: dev => {
      const t = tgTipo(dev), comp = Math.round(+dev.params.sinc) === 1;
      const s = { t: 'SEÑAL', propio: tgPanelTipo, propioLado: 1 };
      if (t <= 5) { s.sw = ['est']; s.swDer = 1; if (t === 5) s.cols = [['den']]; }
      else if (t === 9) s.cols = [['f', 'pw']];
      else if (t <= 8) s.cols = [['f']];
      else if (t === 10) s.cols = [['tasa']];
      else { s.sw = ['curva', 'sinc']; s.cols = [['f1', 'f2'], [comp ? 'cmp' : 'seg']]; }
      return [s, { t: 'SALIDA', sw: ['ent', 'cuando'], cols: [['niv']] }, { t: 'VOLCAR', propio: tgPanelVolcar }];
    },
    build(ctx, host, dev) {
      const p0 = {};
      DEVICES.tongen.p.forEach(d => { const v = dev && dev.params ? +dev.params[d.k] : NaN; p0[d.k] = v === v ? v : d.d; });
      const h = buildWorkletEstereo(ctx, 'tongen-proc', null, { p: p0 });
      /* El ancla del transporte: el BARRIDO en COMPASES va con la rejilla, y
         AL REPRODUCIR mira si suena. */
      h.transporte = a => h.node.port.postMessage({ t: 'tr', b: a.b, ct: a.t, spb: a.spb, on: a.on, cb: a.cb, bpb: a.bpb });
      return h;
    }
  },

  /* ---- MARKOV ----
     Clips MIDI al estilo de otros (ver el banner MARKOV Y HARMOCLIP, delante
     de esta tabla). Nada suyo se automatiza: actúa al pulsar GENERAR. El .mid
     aprendido va en `mid`, oculto, y no viaja en un preset. */
  markov: {
    resumen: 'Clips MIDI al estilo de otros',
    resumenEn: 'MIDI clips in the style of others',
    n: 'Markov', fam: 'gen',
    p: [
      { k: 'fte', n: 'Aprende de', min: 0, max: 1, d: 0, step: 1, sw: ['CLIPS', '.MID'], sinApagado: 1, noauto: 1 },
      { k: 'mid', n: '.mid', d: '', hidden: 1, noauto: 1 },
      { k: 'ord', n: 'Orden', min: 1, max: 4, d: 2, step: 1, noauto: 1 },
      { k: 'scl', n: 'Escala', min: 0, max: 1, d: 0, step: 1, sw: ['TAL CUAL', 'A LA ESCALA'], sinApagado: 1, noauto: 1 },
      { k: 'vcmp', n: 'Compases', min: 0, max: 4, d: 2, step: 1, noauto: 1, format: v => String(MH_VCMP[clamp(Math.round(v), 0, 4)]) }
    ],
    layout: () => [
      { t: 'APRENDER', propio: mkvPanelFuente },
      { t: 'GENERAR', sw: ['scl'], cols: [['ord']], propio: mkvPanelGenerar, propioLado: 1 }
    ],
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- HARMOCLIP ----
     El acompañamiento de una melodía (ver el mismo banner). Los destinos son
     pistas de ESTE proyecto: no viajan en un preset. */
  harmoclip: {
    resumen: 'Acordes y bajo para una melodía',
    resumenEn: 'Chords and bass for a melody',
    n: 'HarmoClip', fam: 'gen',
    p: [
      { k: 'que', n: 'Qué escribe', min: 0, max: 2, d: 2, step: 1, sw: ['ACORDES', 'BAJO', 'LOS DOS'], sinApagado: 1, noauto: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'ritmo', n: 'Cambios', min: 0, max: 2, d: 1, step: 1, sw: ['CADA 2 COMP.', 'POR COMPÁS', 'POR MEDIO'], sinApagado: 1, noauto: 1 },
      { k: 'voc', n: 'Acordes', min: 0, max: 2, d: 0, step: 1, sw: ['TRÍADAS', 'CUATRIADAS', 'SUSPENDIDOS'], sinApagado: 1, noauto: 1 },
      { k: 'var', n: 'Variación', min: 0, max: 100, d: 0, u: ' %', noauto: 1 },
      { k: 'voz', n: 'Posición', min: 0, max: 1, d: 0, step: 1, sw: ['CERRADA', 'ABIERTA'], sinApagado: 1, noauto: 1 },
      { k: 'oct', n: 'Altura', min: 2, max: 6, d: 4, step: 1, noauto: 1, format: v => noteName(60 + 12 * (Math.round(v) - 4)) },
      { k: 'bpat', n: 'Bajo', min: 0, max: 2, d: 0, step: 1, sw: ['LARGO', 'PULSOS', 'OCTAVAS'], sinApagado: 1, noauto: 1 },
      { k: 'boct', n: 'Altura del bajo', min: 0, max: 4, d: 2, step: 1, noauto: 1, format: v => noteName(12 * (Math.round(v) + 1)) },
      { k: 'dstA', n: 'Destino de los acordes', d: '', noauto: 1 },
      { k: 'dstB', n: 'Destino del bajo', d: '', noauto: 1 }
    ],
    layout: () => [
      { t: 'ARMONÍA', sw: ['ritmo', 'voc'], cols: [['var']], propio: hcLectura, propioLado: 1 },
      { t: 'VOCES', sw: ['voz', 'bpat'], cols: [['oct', 'boct']] },
      { t: 'DESTINO', propio: hcPanelDestino }
    ],
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- AUTOMID ----
     De un clip de audio a uno MIDI (ver el banner AUTOMID, delante de esta
     tabla). Nada suyo se automatiza: actúa al pulsar TRANSCRIBIR. Los destinos
     son pistas de ESTE proyecto: no viajan en un preset. */
  automid: {
    resumen: 'De audio a MIDI',
    resumenEn: 'Audio to MIDI',
    n: 'AutoMid', fam: 'gen',
    p: [
      { k: 'modo', n: 'Modo', min: 0, max: 2, d: 0, step: 1, sw: ['TONAL', 'BATERÍA', 'VOZ'], sinApagado: 1, noauto: 1,
        hook() { if (typeof renderChain === 'function') renderChain(); } },
      { k: 'q', n: 'Cuantizar', min: 0, max: 3, d: 0, step: 1, sw: ['LIBRE', '1/16', '1/8', '1/4'], sinApagado: 1, noauto: 1 },
      { k: 'ata', n: 'Ataques', min: 5, max: 95, d: 50, u: ' %', noauto: 1 },
      { k: 'nta', n: 'Confianza', min: 5, max: 95, d: 30, u: ' %', noauto: 1 },
      { k: 'dmin', n: 'Más corta', min: 12, max: 500, d: 128, u: ' ms', noauto: 1 },
      { k: 'grv', n: 'Más grave', min: 21, max: 108, d: 21, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
      { k: 'agu', n: 'Más aguda', min: 21, max: 108, d: 108, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
      { k: 'sG', n: 'Bombo', min: 0, max: 100, d: 17, u: ' %', noauto: 1 },
      { k: 'sM', n: 'Caja', min: 0, max: 100, d: 10, u: ' %', noauto: 1 },
      { k: 'sA', n: 'Charles', min: 0, max: 100, d: 73, u: ' %', noauto: 1 },
      { k: 'nG', n: 'Nota', min: 0, max: 127, d: 36, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
      { k: 'nM', n: 'Nota', min: 0, max: 127, d: 38, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
      { k: 'nA', n: 'Nota', min: 0, max: 127, d: 42, step: 1, noauto: 1, format: v => noteName(Math.round(v)) },
      { k: 'vzs', n: 'Voz', min: 0, max: 100, d: 50, u: ' %', noauto: 1 },
      { k: 'vze', n: 'Estabilidad', min: 0, max: 100, d: 50, u: ' %', noauto: 1 },
      { k: 'vza', n: 'Ataques', min: 0, max: 100, d: 50, u: ' %', noauto: 1 },
      { k: 'vzc', n: 'Curvas', min: 0, max: 1, d: 1, step: 1, sw: ['SIN CURVAS', 'CON CURVAS'], sinApagado: 1, noauto: 1 },
      { k: 'dstT', n: 'Destino', d: '', noauto: 1 },
      { k: 'dstB', n: 'Destino de la batería', d: '', noauto: 1 },
      { k: 'dstV', n: 'Destino de la voz', d: '', noauto: 1 }
    ],
    layout: dev => {
      const m = Math.round(+dev.params.modo || 0);
      return [
        { t: 'TRANSCRIBIR', sw: m === 2 ? ['modo', 'q', 'vzc'] : ['modo', 'q'], propio: amdVisor, propioLado: 1,
          cols: m === 1 ? [['sG', 'nG'], ['sM', 'nM'], ['sA', 'nA']] : m === 2 ? [['vzs', 'vze'], ['vza', 'dmin'], ['grv', 'agu']] : [['ata', 'nta'], ['dmin'], ['grv', 'agu']] },
        { t: 'DESTINO', propio: amdPanelDestino }
      ];
    },
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- DRUMXCHANGER ----
     Cambia los golpes de una batería por muestras, y desde el 18-oct-2026
     suena él mismo (ver el banner DRUMXCHANGER, delante de esta tabla). El
     panel depende del modo y del pad elegido: PAD enseña los mandos del que
     está a la vista, y la Caída del charles sólo en el charles y los platos. */
  drumx: {
    resumen: 'Cambia los golpes de una batería por muestras',
    resumenEn: 'Swaps the hits of a drum part for samples',
    n: 'DrumValuta', fam: 'gen',
    p: dxParams(),
    layout: dev => {
      const i = dxSel(dev);
      const cols = [[['l' + i, 'Nivel'], ['t' + i, 'Tono']], [['u' + i, 'Umbral'], ['s' + i, 'Separación']]];
      if (i === 3 || i === 4) cols.push([['cp', 'Caída']]);
      return [
        { t: 'PADS', sw: ['modo'], propio: dxPanelPads },
        { t: 'PAD', sw: ['a' + i], cols, propio: dxPanelPad, propioLado: 1 },
        { t: 'DETECCIÓN', cols: [['hp', 'lp']], propio: dxVisor, propioLado: 1 },
        { t: 'TOQUE', sw: ['q'], cols: [['din', 'desp']] },
        { t: 'SALIDA', sw: ['vivo', 'orig'], cols: [['vol']], propio: dxPanelSalida, propioLado: 1 },
        { t: 'A MIDI', propio: dxPanelDestino }
      ];
    },
    build(ctx, host, dev) { return dxConstruir(ctx, host, dev); }
  },

  /* ---- KIT KREAITOR ----
     Un golpe o un kit por texto, al pad y al navegador (ver el banner
     KIT KREAITOR, delante de esta tabla). Nada suyo se automatiza: actúa al
     pulsar. */
  aioneshot: {
    resumen: 'Golpes y kits a partir de un texto',
    resumenEn: 'Hits and kits from a text prompt',
    n: 'Kit Kreaitor', fam: 'gen',
    p: [
      { k: 'desc', n: 'Descripción', d: '', noauto: 1 },
      { k: 'seg', n: 'Duración', min: 0.5, max: 6, d: 1.5, step: 0.1, noauto: 1, format: v => (+v).toFixed(1).replace('.', IDIOMA === 'en' ? '.' : ',') + ' s' },
      { k: 'tono', n: 'Tono', min: 0, max: 1, d: 0, step: 1, sw: ['DEL PROYECTO', 'TAL CUAL'], sinApagado: 1, noauto: 1 },
      { k: 'mod', n: 'Modelo', min: 0, max: 2, d: 0, step: 1, sw: ['AUTOMÁTICO', 'SMALL', 'MEDIUM'], sinApagado: 1, noauto: 1 }
    ],
    layout: () => [
      { t: 'PETICIÓN', propio: aioPanelPeticion, propioLado: 1, cols: [['seg']] },
      { t: 'TOMAS', propio: aioPanelTomas },
      { t: 'KIT', propio: aioPanelKit }
    ],
    build(ctx) {
      const g = ctx.createGain(); g.gain.value = 1;
      return { in: g, out: g, set() { } };
    }
  },

  /* ---- CADENA ----
     Ramas en paralelo con sus efectos, mezcladas (banner RACKS · LA CADENA EN
     PARALELO). Su latencia es la de su rama más lenta: `lat` y `latTope`
     reciben el dispositivo, porque sale de lo que lleva dentro. Sin mandos
     todavía: las macros son la fase 2. */
  rack: {
    resumen: 'Ramas en paralelo, cada una con sus efectos, mezcladas',
    resumenEn: 'Parallel branches, each with its own effects, mixed',
    n: 'Cadena', fam: 'rack', esRack: 1, custom: 1,     // su panel trae su propio relleno
    /* Las doce macros (banner RACKS · LAS MACROS; RACKS · DOCE MACROS): de 0 a
       100, a 0 de fábrica. 12 a mano: RACK_MACROS se declara más abajo. */
    p: Array.from({ length: 12 }, (_, i) => ({ k: 'm' + (i + 1), n: 'Macro ' + (i + 1), min: 0, max: 100, d: 0, step: 1, u: ' %', sec: 'MACROS' })).concat(
      /* Los mandos de los REPARTOS (banner RACKS · LOS REPARTOS): sólo tienen
         carril, mapeo y sitio en el Push cuando el reparto los usa (`siDev`). */
      [1, 2, 3].map(j => ({ k: 'x' + j, n: 'Corte ' + j, min: 20, max: 20000, d: [200, 2000, 8000][j - 1], log: 1, u: ' Hz', sec: 'REPARTO',
        siDev: d => rackRep(d) === 'bandas' && repUsadas(d) > j })),
      [{ k: 'tsen', n: 'Sensibilidad', min: 0, max: 100, d: 50, step: 1, u: ' %', sec: 'REPARTO', siDev: d => rackRep(d) === 'trans' },
       { k: 'tdur', n: 'Duración', min: 5, max: 500, d: 80, log: 1, u: ' ms', sec: 'REPARTO', siDev: d => rackRep(d) === 'trans' }]),
    alNacer(d) { d.ramas = [rackRamaNueva()]; d.ramaSel = 0; d.asig = []; d.macSel = 0; },
    lat: (p, sr, d) => d ? rackLat(d, sr, latDev) : 0,
    latTope: (sr, d) => d ? rackLat(d, sr, latTopeDev) : 0,
    build(ctx, host, dev) { return rackConstruir(ctx, host, dev); }
  }
};

/* Un MODULADOR es un dispositivo de `DEVICES` que declara `fam: 'mod'`: no toca
   la senal, mueve mandos. Lo preguntan el motor —para saber a quien hacer
   correr— y la interfaz —para el color, el grupo del navegador y el submenu—,
   asi que se declara aqui, al lado de la tabla, y no en ninguno de los dos. */
const esModulador = tipo => !!(DEVICES[tipo] && DEVICES[tipo].fam === 'mod');

})(); // ── fin de los nombres propios
