/* ============================ INSTRUMENTOS ============================ */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { hoMorphRotulo, padGolpe, instPadsWorklet });
Object.defineProperties(globalThis, { SURGEON_ALGOS: { get: () => SURGEON_ALGOS, enumerable: true, configurable: true }, SURGEON_OPN: { get: () => SURGEON_OPN, enumerable: true, configurable: true }, HO_FORMAS: { get: () => HO_FORMAS, enumerable: true, configurable: true }, HO_DIVN: { get: () => HO_DIVN, enumerable: true, configurable: true }, HO_SRC: { get: () => HO_SRC, enumerable: true, configurable: true }, HO_DST: { get: () => HO_DST, enumerable: true, configurable: true }, HO_FORMAS_MORPH: { get: () => HO_FORMAS_MORPH, enumerable: true, configurable: true }, HO_DST_GRUPOS: { get: () => HO_DST_GRUPOS, enumerable: true, configurable: true }, TX_SRC: { get: () => TX_SRC, enumerable: true, configurable: true }, TX_DST: { get: () => TX_DST, enumerable: true, configurable: true }, TX_DST_GRUPOS: { get: () => TX_DST_GRUPOS, enumerable: true, configurable: true }, BB_KITS: { get: () => BB_KITS, enumerable: true, configurable: true }, BB_NOMBRES: { get: () => BB_NOMBRES, enumerable: true, configurable: true }, BB_808_METAL: { get: () => BB_808_METAL, enumerable: true, configurable: true }, BB_909_METAL: { get: () => BB_909_METAL, enumerable: true, configurable: true }, MTX_RANURAS: { get: () => MTX_RANURAS, enumerable: true, configurable: true }, HLAYOUT: { get: () => HLAYOUT, enumerable: true, configurable: true } });
/* Descriptor de los algoritmos, duplicado del worklet porque viven en ámbitos
   distintos. Solo se usa para dibujar el diagrama de enrutado. */
const SURGEON_ALGOS = [
  { mods: [[3, 2], [2, 1], [1, 0]], fb: 3, x: [0], y: [0], n: 'Serie' },
  { mods: [[2, 1], [3, 1], [1, 0]], fb: 3, x: [0], y: [0], n: 'Doble → A' },
  { mods: [[3, 2], [2, 1], [1, 0], [2, 0]], fb: 3, x: [0], y: [0], n: 'Rama' },
  { mods: [[1, 0], [2, 0], [3, 0]], fb: 3, x: [0], y: [0], n: 'Tres → C' },
  { mods: [[3, 2], [2, 1], [1, 0]], fb: 3, x: [0], y: [1], n: 'Serie + A' },
  { mods: [[2, 1], [1, 0], [3, 0]], fb: 3, x: [0], y: [3], n: 'B2 → C' },
  { mods: [[1, 0], [3, 2]], fb: 3, x: [0], y: [2], n: 'Paralelo' },
  { mods: [[1, 0]], fb: 1, x: [0, 2], y: [1, 3], n: 'Aditivo' }
];
const SURGEON_OPN = ['C', 'A', 'B1', 'B2'];

/* Disposición horizontal de los instrumentos sencillos: cada entrada es una
   sección con sus conmutadores y sus filas de mandos. */
/* Rótulos de las posiciones enumeradas de HarmOSC. Sólo sirven para escribir:
   la guía lista todas las posiciones y el panel las pone en los desplegables.
   Los VALORES de las divisiones viven en el worklet (`HO_DIV`); estas dos
   listas tienen que tener el mismo largo y el mismo orden. Los índices de
   origen y destino son DATOS DEL PROYECTO: los nuevos van al final y ninguno
   se reordena jamás.
   Van ANTES de HLAYOUT porque el reparto del panel las usa al construirse, y
   un `const` no se puede leer antes de declararlo. */
/* Las formas y las divisiones son LAS MISMAS que las de Raids, palabra por
   palabra: un LFO tiene que leerse igual en los dos instrumentos. Están
   escritas otra vez y no compartidas porque `RAIDS_LFO` y `RAIDS_DIV` se
   declaran más abajo que `INSTS`, y un `const` no se puede usar antes. Si se
   toca una, se tocan las dos. */
const HO_FORMAS = ['Seno', 'Triángulo', 'Diente', 'Cuadrada', 'Aleatorio'];
const HO_DIVN = ['4 comp.', '2 comp.', '1 comp.', '1/2', '1/4', '1/8',
  '1/8T', '1/16', '1/16T', '1/32'];
const HO_SRC = ['LFO 1', 'LFO 2', 'Vactrol', 'Memoria', 'Velocidad', 'Nota', 'LFO 3', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
// mismo orden de listado que Raids: los valores conservan su índice
const HO_SRC_ORD = [0, 1, 6, 2, 3, 4, 5, 7, 8, 9, 10];
const HO_DST = ['—', 'Tono', 'Barrido', 'Foco', 'Pares/impares',
  'Fundamental', 'Armónico 2', 'Armónico 3', 'Armónico 4',
  'Armónico 5', 'Armónico 6', 'Armónico 7', 'Armónico 8',
  'Brillo', 'Caída', 'Golpe', 'Memoria', 'Volumen',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3', 'Morph'];
/* El rótulo del mando de Morph: el nombre de la forma cuando está en una, y el
   porcentaje entre medias. Las cinco caen cada 25 %. */
const HO_FORMAS_MORPH = ['SENO', 'TRIÁNGULO', 'DIENTE', 'CUADRADA', 'PULSO'];
function hoMorphRotulo(v) {
  const k = clamp(+v || 0, 0, 100) / 25, i = Math.round(k);
  return Math.abs(k - i) < 0.02 ? T(HO_FORMAS_MORPH[i]) : Math.round(+v || 0) + ' %';
}
/* Cómo se agrupan en el desplegable, igual que en Raids: veintiún destinos en
   una lista plana no se leen. Cada grupo es [rótulo, índices]. */
const HO_DST_GRUPOS = [
  ['', [0]],
  /* Los grupos van en el MISMO ORDEN que las secciones del panel —armónicos,
     espectro, LPG, tono— y no por importancia ni alfabético: quien busca un
     destino lo busca donde está el mando. */
  ['Armónicos', [5, 6, 7, 8, 9, 10, 11, 12]],
  ['Espectro', [2, 3, 4, 21]],
  ['Lowpass Gate', [13, 14, 15, 16]],
  ['Tono', [1]],
  ['LFOs', [18, 19, 20]],
  ['Salida', [17]]
];
/* Orígenes y destinos de la matriz de Texcel. Tienen que casar con los
   `TX_D_*` del worklet, que vive en otro `<script>`: los índices son datos del
   proyecto, así que los nuevos van al final y ninguno se reordena. Aquí los
   orígenes van en orden natural —Texcel nació con los tres LFOs juntos— y no
   hace falta tabla de orden. */
const TX_SRC = ['LFO 1', 'LFO 2', 'LFO 3', 'Envolvente', 'Velocidad', 'Nota', 'Inflexión (MPE)', 'Deslizamiento (MPE)', 'Presión (MPE)', 'Pedal (CC 64)'];
const TX_DST = ['—', 'Tono', 'Estirar', 'Barrido', 'Pares', 'Impares',
  'Barrido ataque', 'Barrido caída', 'Sostenido', 'Anchura', 'Volumen',
  'Frecuencia LFO 1', 'Frecuencia LFO 2', 'Frecuencia LFO 3'];
/* En el orden de las secciones del panel, como en HarmOSC y Raids. */
const TX_DST_GRUPOS = [
  ['', [0]],
  ['Tono', [1, 2, 3, 4, 5]],
  ['Envolvente', [6, 7, 8]],
  ['LFOs', [11, 12, 13]],
  ['Salida', [9, 10]]
];

/* ============================================================================
   BASICBEAT · los tres kits
   BasicBeat nació con un solo juego de sonidos escrito a pelo dentro de su
   `noteOn`. Ahora hay tres, y los dos nuevos son la TR-808 y la TR-909
   MODELADAS, no muestreadas: es lo mismo que hace Drammar con su kit GM —se
   genera por código y no hay un byte de audio en el archivo—, así que el HTML
   no engorda, no depende de ninguna descarga y no hay licencias de por medio.
   Lo que sale suena A 808 y A 909; no es una 808 ni una 909.
   Las doce ranuras son las mismas en los tres kits —una por clase de altura,
   Do bombo, Re caja…— para que un patrón se pueda cambiar de kit sin volver a
   programarlo. Lo que cambia es el nombre y el sonido de cada ranura.
   ========================================================================== */
/* BASIC y no BASICBEAT: dentro del panel de BasicBeat, el nombre largo
   repetía el del instrumento en el único sitio donde ya se sabe cuál es. */
const BB_KITS = ['BASIC', 'TR-808', 'TR-909'];
const BB_NOMBRES = [
  ['Bombo', 'Aro', 'Caja', 'Tom', 'Palmas', 'Zap',
    'Charles', 'Cencerro', 'Charles medio', 'Tono grave', 'Charles abierto', 'Tono agudo'],
  ['Bombo', 'Rimshot', 'Caja', 'Tom', 'Palmas', 'Conga',
    'Charles', 'Cencerro', 'Charles medio', 'Maracas', 'Charles abierto', 'Platillo'],
  ['Bombo', 'Rimshot', 'Caja', 'Tom', 'Palmas', 'Tom medio',
    'Charles', 'Ride', 'Charles medio', 'Crash', 'Charles abierto', 'Crash largo']
];
/* Las seis frecuencias del generador metálico de la TR-808. No son un adorno:
   los charles y el platillo de esa máquina son SEIS cuadradas a estas
   frecuencias pasadas por un filtro, y de ahí sale su timbre. Con ruido
   filtrado, que es el atajo de siempre, suena a caja de ritmos genérica. */
const BB_808_METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
/* La 909 no tenía generador analógico para los platos —eran muestras de 6
   bits—, así que aquí el racimo se desafina y se le mezcla ruido: más sucio y
   más denso que el de la 808, que es la diferencia que se oye. */
const BB_909_METAL = [263, 400, 421, 474, 587, 845];

/* Las ranuras de la matriz, del lado de la interfaz. Tiene que valer lo mismo
   que `RV_RANURAS` del worklet, que vive en otro `<script>` y no se puede leer
   desde aquí; `probar_matriz` comprueba que coinciden. */
const MTX_RANURAS = 8;

const HLAYOUT = {
  synth: [
    { t: 'OSCILADORES', sw: ['w1', 'w2'], rows: [['det', 'oct2', 'sub']] },
    { t: 'FILTRO', rows: [['cut', 'res', 'env']] },
    { t: 'ENVOLVENTE', rows: [['a', 'd'], ['s', 'r']] },
    { t: 'SALIDA', sw: ['mono'], rows: [['gl', 'vol']] }],
  drums: [
    /* Los tres en UNA columna, a petición de Lord Labsubs: `cols` apila en vez
       de repartir en filas, que es para lo que se hizo en HarmOSC. */
    { t: 'SONIDO', cols: [['tune', 'decay', 'snap']] },
    /* El volumen arriba del todo, a la misma altura que la Afinación de la
       sección de al lado, y el selector de kit DEBAJO: a la derecha ensanchaba
       la sección con un botón que dice «TR-808» y no se usa casi nunca. */
    /* El rótulo dice qué ranuras salen por una Drum Aux: BasicBeat no tiene
       rejilla de pads donde marcarlas. */
    { t: 'SALIDA', sw: ['kit'], swAbajo: 1, rows: [['vol']], tag: d => dauxTagBB(d), tagAbajo: 1 }],
  /* La barrita del espectro va en ARMÓNICOS pero la mueven también los mandos
     de ESPECTRO, así que hPanel refresca TODOS los rótulos de un panel con
     cualquier mando: un rótulo que sólo mira su propia sección miente en
     cuanto el valor depende de otra. */
  harmosc: [
    /* Los ocho en UNA fila de deslizadores: puestos en columna, los mandos
       dibujan el espectro ellos solos, que es lo que hace el Verbos con sus
       faders y lo que ocho mandos redondos en dos filas no enseñaban. */
    { t: 'ARMÓNICOS',
      rows: [['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']] },
    /* ESPECTRO y TONO van en UNA columna, no en dos: con tres mandos, dos
       columnas dejan un hueco en la segunda fila y la sección queda coja. Para
       eso está `cols`, que apila. */
    /* Cuatro mandos en DOS columnas: los cuatro apilados, aun a 30 px, ponían
       el panel 15 px por encima del de Raids. En dos columnas el alto sobra y
       van al tamaño de los del Lowpass Gate, como pidió Lord Labsubs. Barrido
       encima de Foco, que van juntos; Morph encima de Pares/Impares. */
    { t: 'ESPECTRO', cols: [['mor', 'pi'], ['bar', 'foco']] },
    /* Los conmutadores COLGADOS de la primera fila (`swDer`) y no encima.
       Puestos encima, las otras seis secciones tienen que reservar su hueco
       —22 px de barra más 6 de separación— para que los mandos caigan a la
       misma altura, y eso ponía a cinco de ellas por encima de los 234 de la
       regla de Raids. Colgados a la derecha no hay barra arriba en ninguna,
       nadie reserva nada y los mandos siguen alineados. */
    /* Los tres conmutadores en COLUMNA a la derecha de los cuatro mandos, a
       petición de Lord Labsubs (6-oct-2026): en fila ensanchaban la sección.
       Los mandos van en `cols` —el mismo cuadro de 2×2— para que la columna
       se cuelgue de la fila de columnas y ocupe su alto entero. */
    { t: 'LOWPASS GATE', sw: ['lpgMod', 'lpgM', 'disp'], swDer: 1, swCol: 1, cols: [['gol', 'bri'], ['cai', 'mem']] },
    /* TONO va pegado al LPG y no detrás de la matriz: los dos hablan de cómo
       suena la nota, y la matriz es otra cosa. */
    { t: 'TONO', cols: [['oct', 'fin'], ['gl', 'mpr']] },
    { t: 'LFO', lfos: [1, 2, 3] },
    { t: 'MODULACIÓN', matriz: { n: MTX_RANURAS, cols: 2, orden: HO_SRC_ORD, grupos: HO_DST_GRUPOS } },
    /* POLI/MONO debajo del Volumen (6-oct-2026). */
    { t: 'SALIDA', sw: ['mono'], swAbajo: 1, rows: [['vol']] }]
};


/* ----------------------------------------------------------------------------
   UN INSTRUMENTO DE PADS EN UN WORKLET · FMDrums y PeakDrums
   Era el `build` de FMDrums, y PeakDrums es el mismo nodo con otro
   procesador: los pads viajan igual, se disparan igual y se automatizan igual.
   `indice(nota)` dice qué pad toca una nota y `fabrica(i)` da el pad de
   fábrica.
   -------------------------------------------------------------------------- */
/* ----------------------------------------------------------------------------
   LA LUZ DE LOS PADS · cada nota que le llega a un instrumento de pads se
   apunta aquí con el instante en que SONARÁ, y el panel enciende el pad cuando
   llega ese instante. No cuando se programa: el transporte programa con más de
   cien milisegundos de adelanto, y una luz que se adelanta a su golpe se lee
   como un fallo de sincronía.
   El instante sale de `midiMarca()`, la misma cuenta que usa la salida MIDI
   para que un aparato de fuera suene con el altavoz: pasa del reloj del
   contexto a `performance.now()` con `getOutputTimestamp()` y le suma la
   latencia del sistema (PDC). Sólo se apunta en el contexto VIVO: un render
   fuera de línea también dispara notas, y no las oye nadie.
   Se apunta la nota tal cual llega; qué pad es lo decide el panel, que es el
   que sabe si las octavas se repiten (FMDrums, PeakDrums) o no (Drammar).
   `panic()` vacía la lista: lo que el transporte ya no va a tocar no se
   enciende.
   -------------------------------------------------------------------------- */
const PAD_GOLPES_MAX = 64;          // un panel cerrado no los consume: no crecen más
function padGolpe(h, ctx, nota, t, vel) {
  if (typeof E === 'undefined' || !E || E.ctx !== ctx) return;
  const q = h.golpes || (h.golpes = []);
  q.push({ nota: +nota, cuando: midiMarca(ctx, t), vel: +vel || 0 });
  globalThis.despertarHasta?.(q[q.length - 1].cuando + 300);   // el pad se enciende a su hora también en reposo (ver EL REPOSO)
  if (q.length > PAD_GOLPES_MAX) q.splice(0, q.length - PAD_GOLPES_MAX);
  /* El Push los lee también (ver PUSH), de su propia cola: la del panel la
     vacía el panel al encender sus pads. */
  if (pushActivo()) {
    const p = h.golpesP || (h.golpesP = []);
    p.push(q[q.length - 1]);
    if (p.length > PAD_GOLPES_MAX) p.splice(0, p.length - PAD_GOLPES_MAX);
  }
}
function instPadsWorklet(ctx, proc, indice, fabrica, n) {
  /* Una salida por pad además de la mezcla: la 1 + i es la del pad i cuando
     una Drum Aux se lo lleva (ver DRUM AUX). */
  const node = nuevoWorklet(ctx, proc, {
    numberOfInputs: 0, numberOfOutputs: 1 + n, outputChannelCount: new Array(1 + n).fill(2)
  });
  const st = { pads: {} };
  return {
    out: node, node, st,
    set(k, v) {
      st[k] = v;
      /* La tabla de pads viaja entera. Son ocho objetos pequenos y del
         clonado se encarga postMessage; mandarla campo a campo obligaria a
         un segundo camino de mensajes que acaba desincronizandose. */
      if (k === 'pads') { node.port.postMessage({ t: 'pads', v: v || {} }); return; }
      node.port.postMessage({ t: 'p', k, v: +v });
    },
    padFor(nota) {
      const i = indice(nota);
      if (i < 0) return null;
      return st.pads[nota] || (st.pads[nota] = fabrica(i));
    },
    /* Un campo suelto de un pad, para la automatización. Escribe en la copia
       del worklet y NO en el proyecto: el panel tiene que seguir enseñando
       el valor escrito a mano, y parar el transporte devuelve el mando ahí.
       El modelo o la máquina se leen al disparar —o, en PeakDrums, al
       empezar el bloque—, así que automatizarlos cambia de motor en el golpe
       siguiente. */
    setPad(nota, k, v) {
      const i = indice(nota);
      if (i >= 0) node.port.postMessage({ t: 'pp', i, k, v: +v });
    },
    preview(nota) { this.noteOn(ctx.currentTime + 0.01, nota, 110); },
    /* Un pad a su propia salida, para una Drum Aux: el worklet deja de
       sumarlo a la mezcla y lo escribe en la salida 1 + i. */
    padSalida(nota) {
      const i = indice(nota);
      if (i < 0) return null;
      node.port.postMessage({ t: 'ruta', i, on: 1 });
      const g = ctx.createGain();
      node.connect(g, 1 + i);
      return g;
    },
    noteOn(t, pitch, vel) {
      node.port.postMessage({ t: 'on', f: Math.round(t * ctx.sampleRate), p: pitch, v: vel });
      padGolpe(this, ctx, pitch, t, vel);
      return 'x';       // la voz la elige la nota: no hay identificador que devolver
    },
    noteOff() { },      // todo golpe es de un tiro
    panic() { node.port.postMessage({ t: 'panic' }); if (this.golpes) this.golpes.length = 0; }
  };
}

})(); // ── fin de los nombres propios
