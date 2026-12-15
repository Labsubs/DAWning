/* Relaciones de frecuencia útiles en FM: los armónicos, sus mitades y un par de
   inarmónicas que dan campana. Es la lista del DX7 recortada a lo que se usa.
   Viven aquí, en el hilo principal, porque el panel también las necesita para
   escribir el valor bajo el mando; el worklet tiene la misma, porque esta
   parte se pega también al principio del bloque #wk (LO COMÚN), en vez de
   tener su propia versión que se quedaría atrás. */
const SG_RATIOS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16];
function sgRatioFijo(r) {
  let mejor = SG_RATIOS[0], d = 1e9;
  for (let i = 0; i < SG_RATIOS.length; i++) {
    const e = Math.abs(Math.log(r / SG_RATIOS[i]));   // cercanía en octavas, no en unidades
    if (e < d) { d = e; mejor = SG_RATIOS[i]; }
  }
  return mejor;
}


/* ============================================================================
   FMDRUMS · constantes compartidas hilo principal ↔ worklet
   El panel necesita los mismos nombres de máquina y los mismos valores de
   fábrica que el motor, así que viven aquí y se inyectan al worklet, igual que
   SG_RATIOS. Dos copias es como se desincronizan el mando y el sonido.
   ========================================================================== */
const FMD_N = 8;                 // ocho partes, y monofónicas
const FMD_NOTA0 = 36;            // Do1, como cualquier rack de batería
/* Frecuencia de referencia de cada máquina con el Tono a cero. No es un
   capricho: un bombo y un charles no se afinan en el mismo sitio, y con una
   sola base el mando de Tono se pasaría media carrera en un extremo. */
const FMD_BASE = [50, 180, 800, 220, 55, 220];
/* Las proporciones de los seis osciladores cuadrados del metal de la caja de
   ritmos clásica —205,3, 304,4, 369,6, 522,7, 540 y 800 Hz—, sobre el primero.
   Aquí son seis osciladores de Peaks que comparten altura y realimentación, y
   el Timbre las abre o las cierra alrededor del primero. */
const FMD_METAL = [1, 1.4827, 1.8003, 2.546, 2.6303, 3.8967];
/* Los dos primeros modos de una membrana circular después de la fundamental
   —los de los ceros de Bessel (1,1) y (2,1)—: lo que separa un tom de una
   conga o de un aro es cuánto suenan. */
const FMD_MEMB = [1, 1.594, 2.136];
/* Ganancia de cada máquina, medida para que el mismo Nivel suene parecido en
   las seis con sus macros en el centro: cuatro voces o seis parciales no
   pueden sumar lo mismo que un seno solo. */
const FMD_GAN = [1.25, 1, 1.2, 1.4, 1, 1.2];
/* Los ocho pads se repiten en cada octava a partir de Do1: tocar Do3 dispara
   el mismo pad que Do1. Las cuatro notas que sobran de la octava (Sol#–Si) no
   disparan nada. Sin esto, un teclado MIDI en su octava de fábrica no sonaría
   y el instrumento parecería roto. */
function fmdIndice(nota) { return padIndice(nota, FMD_NOTA0, FMD_N); }
/* Kit de fábrica. La regla de la casa dice que insertar algo y no tocar nada
   no debe cambiar el sonido; en un instrumento eso se traduce en que suene a
   algo desde el primer golpe, no en que haya que construirlo antes.
   Desde el 4-oct-2026, a petición de Lord Labsubs, los ocho salen con el
   TONO a 0: cada pad suena en la referencia de su máquina (`FMD_BASE`) y la
   afinación se pone a mano. Un proyecto guardado conserva la suya, porque el
   pad se guarda entero. */
const FMD_PRESET = [
  { nom: 'Bombo', maq: 0, ton: 0, cai: 0.5, tim: 50, frm: 25, bar: 50, con: 20, peg: 40 },
  { nom: 'Caja', maq: 1, ton: 0, cai: 0.28, tim: 55, frm: 45, bar: 25, con: 45, peg: 30 },
  { nom: 'Palmas', maq: 1, ton: 0, cai: 0.22, tim: 88, frm: 62, bar: 0, con: 72, peg: 20 },
  { nom: 'Aro', maq: 3, ton: 0, cai: 0.08, tim: 70, frm: 60, bar: 20, con: 10, peg: 55 },
  { nom: 'Charles', maq: 2, ton: 0, cai: 0.07, tim: 55, frm: 60, bar: 0, con: 15, peg: 15, choke: 1, fti: 3, fco: 3500, fre: 10, fen: 0, niv: 4 },
  { nom: 'Charles ab.', maq: 2, ton: 0, cai: 0.55, tim: 55, frm: 60, bar: 0, con: 45, peg: 15, choke: 1, fti: 3, fco: 3500, fre: 10, fen: 0, niv: 4 },
  { nom: 'Tom', maq: 3, ton: 0, cai: 0.45, tim: 25, frm: 20, bar: 40, con: 30, peg: 25 },
  { nom: 'Bajo', maq: 4, ton: 0, cai: 0.6, tim: 50, frm: 55, bar: 10, con: 60, peg: 10, fti: 1, fco: 400, fre: 35, fen: 60, fat: 2, fde: 350 }
];
function fmdPad(i) {
  const pre = FMD_PRESET[i] || FMD_PRESET[FMD_PRESET.length - 1];
  return Object.assign({
    nom: 'Pad ' + (i + 1), maq: 0, ton: 0, cai: 0.35,
    tim: 50, frm: 40, bar: 30, con: 40, peg: 25,
    niv: 0, pan: 0, vsens: 1, choke: 0,
    // el filtro del pad, apagado; Ataque y Caída en milisegundos
    fti: 0, fco: 1200, fre: 20, fen: 50, fat: 2, fde: 250
  }, pre);
}


/* ============================================================================
   PEAKDRUMS · constantes compartidas hilo principal ↔ worklet
   Los trece modelos, sus mandos y la fórmula de cada mando viven aquí y se
   inyectan al worklet, como las tablas de FMDrums: el panel tiene que escribir
   «47,0 Hz» con el MISMO número que usa el motor para sonar a 47 Hz.
   ========================================================================== */
const PKD_N = 12;                // doce pads, monofónicos: una octava entera
const PKD_NOTA0 = 36;            // Do1, y se repiten en cada octava
/* Qué pad dispara una nota. Es la regla de FMDrums —los pads desde Do1, que
   se repiten en cada octava— y por eso es la misma función: `padIndice` la
   escriben los dos con su origen y su número. A FMDrums, con ocho, le sobran
   Sol# a Si; a PeakDrums, con doce, no le sobra ninguna nota. */
function padIndice(nota, n0, n) {
  const i = ((Math.round(nota) - n0) % 12 + 12) % 12;
  return i < n ? i : -1;
}
function pkdIndice(nota) { return padIndice(nota, PKD_NOTA0, PKD_N); }
/* Lo que hace cada mando de los cinco modelos propios. Van en el rango
   0–65535 de los de Peaks —así un mando es un mando, venga de donde venga— y
   las fórmulas son las de BouncingGrooves, copiadas. Una función que devuelve
   el objeto, y no el objeto, porque así se inyecta al worklet con `toString`
   y los dos lados leen la MISMA fórmula. */
function pkdMapas() {
  return {
    /* 909 BD: el tono es donde acaba el barrido, el barrido cuánto arranca por
       encima, y el decay va LINEAL hasta 3 s para que el porcentaje que se lee
       sea la parte de esos 3 s. */
    bd9Tono: p => 30 * Math.pow(3, p / 65535),          // 30 – 90 Hz
    bd9Barrido: p => Math.pow(12, p / 65535),           // ×1 – ×12
    bd9Dec: p => 3 * p / 65535,                         // 0 – 3 s
    bd9Click: p => p / 65535,
    /* Frecuencia del pasa-banda de los charles: réplica de `set_frequency` de
       `high_hat.h` con el recorrido ensanchado de BouncingGrooves —de la nota
       89 a la 115 de `lut_svf_cutoff`, con las dos pasadas del filtro—. */
    hhFiltroHz: p => {
      const f = Math.min(115 << 7, (89 << 7) + ((p * 3330) >> 16));
      return Math.min(12000, 880 * Math.pow(2, (f / 128 - 69) / 12));
    },
    clapHz: p => 300 * Math.pow(10, p / 65535),         // 300 Hz – 3 kHz
    clapManos: p => 2 + Math.min(4, (p * 5) >> 16),     // 2 – 6 ráfagas
    clapSep: p => 0.003 * Math.pow(10, p / 65535),      // 3 – 30 ms entre ráfagas
    clapDec: p => 0.03 * Math.pow(40, p / 65535),       // 30 ms – 1,2 s de cola
    t8Tono: p => 50 * Math.pow(6, p / 65535),           // 50 – 300 Hz, donde acaba el barrido
    t8Barrido: p => 1 + 3 * p / 65535,                  // ×1 – ×4 por encima
    t8Dec: p => 2 * p / 65535,                          // 0 – 2 s
    t8Golpe: p => p / 65535,                            // la baqueta
    r9Tono: p => 800 * Math.pow(5, p / 65535),          // 800 Hz – 4 kHz
    r9Dec: p => 0.08 * p / 65535,                       // 0 – 80 ms
    r9Ruido: p => p / 65535,
    r9Filtro: p => 1500 * Math.pow(4, p / 65535),       // 1,5 – 6 kHz
    rd9Tono: p => Math.pow(2, (p / 65535) * 2 - 1),     // ÷2 – ×2 sobre el racimo
    rd9Dec: p => 4 * p / 65535,                         // 0 – 4 s
    rd9Brillo: p => p / 65535,
    rd9Campana: p => p / 65535
  };
}
const PKDM = pkdMapas();
/* Los trece modelos, en el orden de BouncingGrooves —sin «Sample», que no es
   un modelo sino la muestra del canal, y eso aquí lo hace Drammar—. `fn` es la
   función del firmware (`ProcessorFunction` de peaks/processors.h) y `idx` el
   canal de Peaks: con 1 el charles es abierto y el FM Drum trabaja en rango de
   caja, como el segundo canal del módulo. Los propios llevan `fn: -1` y `nat`.
   `f` dice cómo se LEE cada mando en el panel (`PKD_FMT`).
   El ÍNDICE es dato del proyecto: un modelo nuevo va AL FINAL.
   UN RÓTULO CAMBIA respecto a BouncingGrooves: el mando que allí se llama
   «Tono» en el 808 BD, el Snare Drum y el Randomised BD aquí es «Color»,
   porque en DAWning «Tono» es siempre altura —en inglés sale «Pitch»— y en
   esos tres es el paso bajo de salida o el reparto entre los modos del
   cuerpo. El mando es el mismo. */
const PKD_MODELOS = [
  { id: 'bd', nom: '808 BD', fn: 3, idx: 0, p: ['Frecuencia', 'Punch', 'Color', 'Decay'], f: ['bi', 'pct', 'pct', 'pct'], def: [26000, 44000, 30000, 36000] },
  { id: 'bd909', nom: '909 BD', fn: -1, nat: 'bd909', idx: 0, p: ['Tono', 'Barrido', 'Decay', 'Clic'], f: ['b9hz', 'b9bar', 'pct', 'pct'], def: [26790, 41883, 13107, 32768] },
  { id: 'sd', nom: 'Snare Drum', fn: 4, idx: 1, p: ['Frecuencia', 'Color', 'Snappy', 'Decay'], f: ['bi', 'pct', 'pct', 'pct'], def: [32768, 36000, 42000, 30000] },
  { id: 'clap', nom: 'Clap', fn: -1, nat: 'clap', idx: 0, p: ['Tono', 'Manos', 'Dispersión', 'Decay'], f: ['chz', 'cman', 'csep', 'cdec'], def: [34270, 19660, 34270, 35400] },
  { id: 'tom808', nom: 'Tom', fn: -1, nat: 'tom808', idx: 0, p: ['Tono', 'Barrido', 'Decay', 'Baqueta'], f: ['t8hz', 't8bar', 'pct', 'pct'], def: [21280, 21845, 18022, 10486] },
  { id: 'rim909', nom: 'Rimshot', fn: -1, nat: 'rim909', idx: 0, p: ['Tono', 'Decay', 'Ruido', 'Filtro'], f: ['r9hz', 'pct', 'pct', 'r9f'], def: [31680, 16384, 32768, 35800] },
  { id: 'ride909', nom: 'Ride', fn: -1, nat: 'ride909', idx: 0, p: ['Tono', 'Decay', 'Brillo', 'Campana'], f: ['rd9t', 'pct', 'pct', 'pct'], def: [32768, 19660, 32768, 21845] },
  /* `gan`: dB a la SALIDA del modelo (11-oct-2026). Los dos charles de Peaks
     salen unos 7 dB por debajo del resto en pico —medido con los mandos de
     fábrica: −18,8 y −17,7 dBFS contra −10 a −12 del bombo, la caja o las
     palmas—. El modelo no se toca: sigue siendo el de BouncingGrooves muestra
     a muestra, y la ganancia va detrás, con el nivel del pad. */
  { id: 'hh', nom: 'Hi-hat cerrado', fn: 5, idx: 0, gan: 7, p: ['Frecuencia', 'Decay', 'Aleat. frecuencia', 'Aleat. decay'], f: ['hhz', 'pct', 'pct', 'pct'], def: [14200, 18000, 0, 0] },
  { id: 'oh', nom: 'Hi-hat abierto', fn: 5, idx: 1, gan: 7, p: ['Frecuencia', 'Decay', 'Aleat. frecuencia', 'Aleat. decay'], f: ['hhz', 'pct', 'pct', 'pct'], def: [14100, 34000, 0, 0] },
  { id: 'fmb', nom: 'FM Drum · grave', fn: 6, idx: 0, p: ['Frecuencia', 'Cantidad FM', 'Decay', 'Ruido'], f: ['pct', 'pct', 'pct', 'pct'], def: [22000, 26000, 36000, 2000] },
  { id: 'fms', nom: 'FM Drum · caja', fn: 6, idx: 1, p: ['Frecuencia', 'Cantidad FM', 'Decay', 'Ruido'], f: ['pct', 'pct', 'pct', 'pct'], def: [30000, 30000, 26000, 30000] },
  { id: 'rbd', nom: 'Randomised BD', fn: 17, idx: 0, p: ['Color', 'Decay', 'Aleat. frecuencia', 'Aleat. golpe'], f: ['pct', 'pct', 'pct', 'pct'], def: [30000, 36000, 12000, 20000] },
  { id: 'rsd', nom: 'Randomised SD', fn: 18, idx: 1, p: ['Frecuencia', 'Snappy', 'Aleat. frecuencia', 'Aleat. golpe'], f: ['bi', 'pct', 'pct', 'pct'], def: [32768, 40000, 10000, 20000] }
];
/* El kit de fábrica, en las notas de General MIDI donde caben: bombo en el 36,
   caja en el 38, palmas en el 39 y charles cerrado en el 42. Así las cuatro
   líneas de fábrica de BeatCells —36, 38, 42 y 39— tocan bombo, caja, charles
   y palmas, que es lo que dicen que tocan. Los dos charles comparten grupo de
   choke y arrancan con el pasa-banda en 7 kHz y a −4 dB, que es como los pone
   la sesión inicial de BouncingGrooves; la caja a −5 y el bombo a −1, también.
   Del 44 al 47, los modelos que el kit no usa hasta ahí: otro bombo, los dos
   FM Drum —un tom grave y una caja aguda— y la caja a la deriva. */
const PKD_KIT = [
  { mod: 0, niv: -1 },                                   // 36 · 808 BD
  { mod: 5 },                                            // 37 · Rimshot
  { mod: 2, niv: -5 },                                   // 38 · Snare Drum
  { mod: 3 },                                            // 39 · Clap
  { mod: 6 },                                            // 40 · Ride
  { mod: 4 },                                            // 41 · Tom
  { mod: 7, p0: 40050, niv: -4, pan: 0.2, choke: 1 },    // 42 · Hi-hat cerrado
  { mod: 8, p0: 40050, niv: -4, pan: -0.25, choke: 1 },  // 43 · Hi-hat abierto
  { mod: 1 },                                            // 44 · 909 BD
  { mod: 9 },                                            // 45 · FM Drum · grave
  { mod: 10 },                                           // 46 · FM Drum · caja
  { mod: 12 }                                            // 47 · Randomised SD
];
/* Los mandos de un modelo, con los de fábrica. Al cambiar de modelo un pad
   vuelve a ellos: el 40 % de un Clap no significa nada en un Ride. */
function pkdMandos(mod) {
  const m = PKD_MODELOS[mod] || PKD_MODELOS[0];
  return { p0: m.def[0], p1: m.def[1], p2: m.def[2], p3: m.def[3] };
}
function pkdPad(i) {
  const k = PKD_KIT[i] || PKD_KIT[0];
  const m = PKD_MODELOS[k.mod];
  return Object.assign({
    nom: m.nom, mod: k.mod, niv: 0, pan: 0, vsens: 1, choke: 0
  }, pkdMandos(k.mod), k);
}
