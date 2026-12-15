/* ============================================================================
   SPSDRUMS · constantes compartidas hilo principal ↔ worklet
   La caja de ritmos que reinterpreta las máquinas de la Elektron Machinedrum
   (SPS-1 UW, OS 1.63). El panel y el motor tienen que leer la MISMA lista de
   máquinas, los mismos nombres de mando y los mismos valores de fábrica, así
   que viven aquí y se inyectan al worklet, como las de FMDrums y PeakDrums.
   ========================================================================== */
const SPS_N = 16;                // dieciséis pads: las dieciséis pistas del aparato
/* El mapa de notas de la Machinedrum: la pista 1 en el 36 y la 16 en el 62.
   NO se repite por octavas, al revés que FMDrums y PeakDrums: es el que trae
   el aparato de fábrica, y así una secuencia escrita para él toca aquí lo
   mismo. Una nota que no está en la lista no dispara nada. */
const SPS_NOTAS = [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62];
function spsIndice(nota) { return SPS_NOTAS.indexOf(Math.round(+nota)); }
/* Las máquinas, con los nombres de mando del aparato —PTCH, DEC…, que se
   quedan en su idioma: son los que lleva serigrafiados— y sus valores de
   fábrica, de 0 a 127 como los manda la Machinedrum. Un nombre vacío es un
   mando que esa máquina no tiene. `nom` es lo que enseña la pantalla del
   aparato, y por eso es el mismo `id`.
   EL ÍNDICE ES DATO DEL PROYECTO —lo guarda cada pad y lo mueve su carril de
   automatización—: una máquina nueva va AL FINAL de la lista, nunca en medio
   de su familia. Las E12 llevan `rom`: suenan con las muestras de la ROM del
   usuario, y sin ella el desplegable no las deja elegir. */
const SPS_MAQUINAS = [
  ['GND', 'GND-SN', 'PTCH DEC RAMP RDEC', '73 96 0 0'],
  ['GND', 'GND-NS', 'DEC', '64'],
  ['GND', 'GND-IM', 'UP UVAL DOWN DVAL', '64 127 0 127'],
  ['TRX', 'TRX-BD', 'PTCH DEC RAMP RDEC STRT NOIS HARM CLIP', '64 64 0 0 0 0 0 0'],
  ['TRX', 'TRX-SD', 'PTCH DEC BUMP BENV SNAP TONE TUNE CLIP', '64 32 0 64 64 64 64 0'],
  ['TRX', 'TRX-XT', 'PTCH DEC RAMP RDEC DAMP DIST DTYP', '64 48 48 102 64 0 0'],
  ['TRX', 'TRX-CP', 'CLPY TONE HARD RICH RATE ROOM RSIZ RTUN', '64 64 127 64 64 32 32 64'],
  ['TRX', 'TRX-RS', 'PTCH DEC DIST', '64 32 0'],
  ['TRX', 'TRX-CB', 'PTCH DEC ENH DAMP TONE BUMP', '64 64 64 0 64 64'],
  ['TRX', 'TRX-CH', 'GAP DEC HPF LPF MTAL', '32 32 64 64 64'],
  ['TRX', 'TRX-OH', 'GAP DEC HPF LPF MTAL', '64 64 64 64 64'],
  ['TRX', 'TRX-CY', 'RICH DEC TOP TTUN SIZE PEAK', '64 64 64 64 64 64'],
  ['TRX', 'TRX-MA', 'ATT SUS REV DAMP RATL RTYP TONE HARD', '32 32 0 0 64 64 64 64'],
  ['TRX', 'TRX-CL', 'PTCH DEC DUAL ENH TUNE CLIC', '64 32 64 0 64 0'],
  ['TRX', 'TRX-XC', 'PTCH DEC RAMP RDEC DAMP DIST DTYP', '64 32 32 96 0 0 0'],
  ['TRX', 'TRX-B2', 'PTCH DEC RAMP HOLD TICK NOIS DIRT DIST', '0 64 96 64 0 0 0 0'],
  ['TRX', 'TRX-S2', 'PTCH DEC NOIS NDEC POWR TUNE NTUN NTYP', '64 32 32 96 0 0 0 0'],
  ['EFM', 'EFM-BD', 'PTCH DEC RAMP RDEC MOD MFRQ MDEC MFB', '36 76 64 55 64 64 32 127'],
  ['EFM', 'EFM-SD', 'PTCH DEC NOIS NDEC MOD MFRQ MDEC HPF', '64 55 64 64 64 32 44 16'],
  ['EFM', 'EFM-XT', 'PTCH DEC RAMP RDEC MOD MFRQ MDEC CLIC', '64 64 38 87 48 84 55 127'],
  ['EFM', 'EFM-CP', 'PTCH DEC CLPS CDEC MOD MFRQ MDEC HPF', '83 41 64 36 32 64 127 32'],
  ['EFM', 'EFM-RS', 'PTCH DEC MOD HPF SNAR SPTC SDEC SMOD', '64 32 64 32 64 64 44 64'],
  ['EFM', 'EFM-CB', 'PTCH DEC SNAP FB MOD MFRQ MDEC', '64 64 64 96 64 64 64'],
  ['EFM', 'EFM-HH', 'PTCH DEC TREM TFRQ MOD MFRQ MDEC FB', '96 32 0 0 64 64 64 127'],
  ['EFM', 'EFM-CY', 'PTCH DEC FB HPF MOD MFRQ MDEC', '64 72 96 127 64 32 64']
].map(([fam, id, p, d]) => {
  const ps = p.split(' '), ds = d.split(' ').map(Number), o = { id, fam, nom: id, p: [], def: [] };
  for (let i = 0; i < 8; i++) { o.p.push(ps[i] || ''); o.def.push(ds[i] || 0); }
  return o;
});
/* Las dieciséis E12, en el orden del aparato. Los mandos 1, 2 y 5 a 8 son los
   mismos en todas —PTCH, DEC, STRT, RTRG, RTIM y BEND— y el 3 y el 4 los de
   cada muestra; de fábrica cambian la caída y esos dos. */
[['BD', 'SNAP SPLN', '64 64 64'], ['SD', 'HP RING', '80 0 0'], ['HT', 'HP HPQ', '86 0 0'], ['LT', 'HP HPQ', '82 0 0'],
 ['CP', 'HP HPQ', '127 0 0'], ['RS', 'HP RATL', '64 0 0'], ['CB', 'HP HPQ', '64 0 0'], ['CH', 'HP HPQ', '80 48 0'],
 ['OH', 'HP STOP', '127 32 127'], ['RC', 'HP BELL', '96 0 0'], ['CC', 'HP HPQ', '96 0 0'], ['BR', 'HP REAL', '96 0 0'],
 ['TA', 'HP HPQ', '96 0 0'], ['TR', 'HP HPQ', '76 0 0'], ['SH', 'HP SLEW', '127 0 127'], ['BC', 'HP BC', '64 0 127']
].forEach(([s, p34, d234]) => {
  const [a, b] = p34.split(' '), [d2, d3, d4] = d234.split(' ').map(Number);
  SPS_MAQUINAS.push({ id: 'E12-' + s, fam: 'E12', nom: 'E12-' + s, rom: 1,
    p: ['PTCH', 'DEC', a, b, 'STRT', 'RTRG', 'RTIM', 'BEND'], def: [64, d2, d3, d4, 0, 0, 64, 64] });
});
/* Lo que vino después va AL FINAL, porque el índice es dato del proyecto:
   · GND--, la pista vacía del aparato: no suena. Es lo que ponen los kits de
     fábrica donde el aparato llevaba una máquina que SPSDrums no tiene (P-I,
     RAM…), y el pad conserva el nombre de aquélla;
   · las treinta y dos ROM, que tocan el banco de muestras UW de fábrica de la
     imagen del usuario —ROM-n la muestra n−1— y por eso llevan `rom`, como las
     E12. Los mandos y sus valores de fábrica, los del aparato. */
SPS_MAQUINAS.push({ id: 'GND--', fam: 'GND', nom: 'GND--', p: ['', '', '', '', '', '', '', ''], def: [0, 0, 0, 0, 0, 0, 0, 0] });
for (let i = 1; i <= 32; i++) {
  const id = 'ROM-' + (i < 10 ? '0' : '') + i;
  SPS_MAQUINAS.push({ id, fam: 'ROM', nom: id, rom: 1,
    p: ['PTCH', 'DEC', 'HOLD', 'BRR', 'STRT', 'END', 'RTRG', 'RTIM'], def: [64, 64, 127, 0, 0, 127, 0, 64] });
}
function spsMaqIndice(id) { return SPS_MAQUINAS.findIndex(m => m.id === id); }
/* La sección de pista de la Machinedrum, de fábrica: la modulación de
   amplitud y la distorsión a cero, el ecualizador plano, el filtro abierto y
   sin reducir el muestreo. Así la pista no toca lo que sale de la máquina. */
const SPS_PISTA_FAB = { amd: 0, amf: 0, eqf: 64, eqg: 64, flf: 0, flw: 127, flq: 0, srr: 0, dst: 0 };
/* El kit de fábrica, el de la Machinedrum: las pistas con el nombre que les da
   el aparato y la máquina que llevan. Los tres toms son la misma máquina a tres
   alturas, y el crash es el ride con la caída larga. */
const SPS_KIT = [
  { nom: 'BD', maq: 'TRX-BD' }, { nom: 'SD', maq: 'TRX-SD' },
  { nom: 'HT', maq: 'TRX-XT', p1: 88 }, { nom: 'MT', maq: 'TRX-XT', p1: 64 }, { nom: 'LT', maq: 'TRX-XT', p1: 40 },
  { nom: 'CP', maq: 'TRX-CP' }, { nom: 'RS', maq: 'TRX-RS' }, { nom: 'CB', maq: 'TRX-CB' },
  { nom: 'CH', maq: 'TRX-CH' }, { nom: 'OH', maq: 'TRX-OH' },
  { nom: 'RC', maq: 'TRX-CY' }, { nom: 'CC', maq: 'TRX-CY', p2: 112 },
  { nom: 'M1', maq: 'EFM-BD' }, { nom: 'M2', maq: 'EFM-SD' }, { nom: 'M3', maq: 'EFM-HH' }, { nom: 'M4', maq: 'EFM-CB' }
];
/* Los ocho mandos de fábrica de una máquina. Al cambiar de máquina un pad
   vuelve a ellos: el 40 de un DEC de bombo no es el de un charles. */
function spsMandos(maq) {
  const m = SPS_MAQUINAS[maq] || SPS_MAQUINAS[0], o = {};
  for (let i = 0; i < 8; i++) o['p' + (i + 1)] = m.def[i];
  return o;
}
/* Un pad de fábrica. VOL a 127, LEVEL a 100 y PAN en el centro (64) son los de
   una pista de la Machinedrum recién puesta; la sensibilidad a la velocidad, el
   choke y el euclídeo son los de los otros instrumentos de pads. */
function spsPad(i) {
  const k = SPS_KIT[i] || SPS_KIT[0];
  const maq = Math.max(0, spsMaqIndice(k.maq));
  const o = Object.assign({ nom: k.nom, maq }, spsMandos(maq), SPS_PISTA_FAB, {
    vol: 127, pan: 64, lev: 100, vsens: 1, choke: 0
  });
  for (const c in k) if (c !== 'nom' && c !== 'maq') o[c] = k[c];
  return o;
}


/* ============================================================================
   TEXCEL · constantes compartidas hilo principal ↔ worklet
   El Grapher del panel y el motor tienen que leer las mismas escalas y los
   mismos valores de fábrica: viven aquí y se inyectan, como las de FMDrums.
   ========================================================================== */
const TX_N = 32;               // treinta y dos armónicos por voz: las 32 células del Acxel
const TX_VOCES = 8;            // y ocho voces, las 256 de su configuración de serie
const TX_ATK = [0.001, 2];     // ATAQUE, de 1 ms a 2 s, logarítmico
const TX_CAI = [0.02, 20];     // CAÍDA —lo que tarda en bajar 40 dB—, de 20 ms a 20 s
const TX_BMAX = 0.004;         // la escala de Estirar: al 60 %, B de 0,00144
const TX_ESTIRA = 15.8;        // lo que se dispara a partir del 60 %: a tope, B de 0,05
/* Estirar va al cuadrado hasta el 60 % —el primer tercio es el terreno de un
   piano, B de 0,0001 a 0,0005, y de ahí sube a campana—, y a partir de ahí
   SE DISPARA, a petición de Lord Labsubs: se multiplica por
   exp(15,8·(e − 0,6)²), que empalma sin escalón ni cambio de pendiente y a
   tope da B = 0,05, doce veces y media lo que daba antes. Con eso el
   armónico 10 cae en 24,5 veces la fundamental y no en 10,2: un gong, un
   metal, no una cuerda. El análisis de la resíntesis se sigue quedando en
   0,004 como mucho, que es donde una muestra de verdad deja de parecer una
   cuerda; con la curva nueva eso cae en el 78 % del mando (`txEst`). */
/* El filtro K de la BS.1770 —estante de agudos + paso alto «RLB»— para
   cualquier frecuencia de muestreo. Es la cuenta de libebur128 y pyloudnorm:
   a 48 kHz reproduce la tabla de la norma a 1e-8. Devuelve los dos biquads
   seguidos, [b0 b1 b2 a1 a2] del estante y [b0 b1 b2 a1 a2] del paso alto,
   normalizados con a0 = 1. Vive aquí porque la usan el worklet de LoudIX y
   su prueba. */
function lufsCoefs(sr) {
  let f0 = 1681.974450955533, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr);
  const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const e = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0,
    2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr);
  a0 = 1 + K / Q + K * K;
  return e.concat([1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]);
}
function txB(est) {
  const e = Math.max(0, Math.min(100, +est || 0)) / 100, d = e > 0.6 ? e - 0.6 : 0;
  return TX_BMAX * e * e * Math.exp(TX_ESTIRA * d * d);
}
/* Las plantillas del Grapher. Cada una rellena las tres páginas; son puntos
   de partida para dibujar encima, no presets cerrados. */
function txPlantilla(nom) {
  const niv = [], atk = [], cai = [];
  for (let i = 0; i < TX_N; i++) {
    const h = i + 1;
    let a = 0, t = 0.004, d = Math.min(20, 3 / Math.sqrt(h));
    if (nom === 'cuadrada') a = h & 1 ? 1 / h : 0;
    else if (nom === 'triangulo') a = h & 1 ? 1 / (h * h) : 0;
    else if (nom === 'organo') {
      /* Las siete barras de un órgano de ruedas que caen en armónicos:
         16', 8', 5⅓', 4', 2⅔', 2' y 1' —la fundamental es la de 16'—. */
      const barras = { 1: 1, 2: 0.8, 3: 0.6, 4: 0.7, 6: 0.5, 8: 0.45, 16: 0.3 };
      a = barras[h] || 0; t = 0.008; d = 20;
    } else if (nom === 'pulsada') {
      /* Una cuerda pulsada a un séptimo de su largo: el armónico 7 y sus
         múltiplos no suenan, y los agudos mueren antes que los graves. */
      a = Math.abs(Math.sin(Math.PI * h / 7)) / h; t = 0.002; d = Math.min(20, 4 / Math.pow(h, 0.8));
    } else a = 1 / h;                   // diente de sierra
    niv.push(+a.toFixed(6)); atk.push(t); cai.push(+d.toFixed(4));
  }
  return { niv, atk, cai };
}
/* El Grapher de fábrica: la sierra, y sin muestra analizada. */
function txGrafDefecto() { return Object.assign(txPlantilla('sierra'), { nom: '', f0: 0 }); }

/* ---------- FFT radix-2 in-place ----------
   La del Phase Vocoder del worklet. Sube aquí el 23-sep-2026 porque la
   resíntesis de Texcel analiza en el hilo principal: una sola FFT para los dos,
   inyectada al worklet con `toString` como las tablas de FMDrums. */
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inv ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    const h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const ur = re[i + k], ui = im[i + k];
        const xr = re[i + k + h], xi = im[i + k + h];
        const vr = xr * cr - xi * ci, vi = xr * ci + xi * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + h] = ur - vr; im[i + k + h] = ui - vi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}


/* ----------------------------------------------------------------------------
   MODULOR · la tabla de destinos de modulacion
   Vive aqui, en el bloque compartido, porque hacen falta LOS DOS lados: el
   panel escribe los nombres en los desplegables y el worklet aplica el numero.
   Se inyecta al worklet como SG_RATIOS y las tablas de FMDrums.

   EL INDICE ES UN DATO DEL PROYECTO —lo guarda el parametro y lo guarda un
   carril de automatizacion—, asi que esta lista NO se reordena nunca: lo que
   venga nuevo se anade AL FINAL. Por eso los efectos de la fase 2 entraran
   detras y no en medio, aunque en el desplegable salgan agrupados donde toca.

   `osc` dice de que ranura de oscilador depende un destino: el desplegable
   solo ensena los destinos que EXISTEN, asi que anadir un oscilador alarga la
   lista sola y quitarlo la acorta, sin ninguna tabla que mantener aparte.
   -------------------------------------------------------------------------- */
const MDL_DEST = (() => {
  const l = [{ n: '—', g: '' }, { n: 'Tono', g: 'GLOBAL' }, { n: 'VCA · Amplitud', g: 'GLOBAL' },
    { n: 'Filtro · Corte', g: 'FILTRO' }, { n: 'Filtro · Resonancia', g: 'FILTRO' }];
  /* `nb` es el nombre A SECAS y `mac` dice CUAL de los macros del oscilador es,
     porque su rotulo depende del motor que tenga puesto la ranura: lo que en un
     Braids es TIMBRE, en la FM es INDICE. El indice de la entrada no cambia
     —es dato del proyecto y de los carriles de automatizacion—; el rotulo lo
     pone el panel al dibujar la lista. */
  [['Timbre', 'tim'], ['Color', 'col'], ['Nivel', 'lvl'], ['Afinación', 'fin']].forEach(([nb, mac]) => {
    for (let i = 1; i <= 4; i++) l.push({ n: 'Osc ' + i + ' · ' + nb, nb, g: 'OSC ' + i, osc: i, mac });
  });
  /* Y lo que se anadio despues va AL FINAL, sin tocar nada de lo de arriba, por
     la misma razon: los indices los guardan los proyectos. */
  [['Ataque', 'atk'], ['Caída', 'dec'], ['Sostenido', 'sus'],
   ['Release', 'rel'], ['Brillo', 'bri']].forEach(([nb, par]) => {
    for (let i = 1; i <= 4; i++) l.push({ n: 'Env ' + i + ' · ' + nb, nb, g: 'ENV ' + i, env: i, par });
  });
  /* «Frecuencia» y no «Velocidad»: es el mismo mando que el panel rotula así,
     y 'Velocidad' en el diccionario es la de una nota —salía «LFO 2 · Velocity»—.
     Sólo cambia el rótulo: el índice de la entrada no se mueve. */
  [['Frecuencia', 'r'], ['Cantidad', 'amt']].forEach(([nb, par]) => {
    for (let i = 1; i <= 4; i++) l.push({ n: 'LFO ' + i + ' · ' + nb, nb, g: 'LFO ' + i, lfo: i, par });
  });
  /* Y los tres mandos del efecto, que tambien cambian de nombre segun el
     algoritmo que tenga puesto: el primero es PLIEGUES en el plegador y
     FRECUENCIA en el anillo. */
  [['Empuje', 'a'], ['Sesgo', 'b'], ['Mezcla', 'mix']].forEach(([nb, mac]) => {
    l.push({ n: 'Efecto · ' + nb, nb, g: 'EFECTO', ef: 1, mac });
  });
  // y el empuje del filtro, del 18-sep-2026, detrás de todo lo anterior
  l.push({ n: 'Filtro · Empuje', g: 'FILTRO' });
  return l;
})();

/* ----------------------------------------------------------------------------
   LOS CINCO MODELOS DEL FILTRO DE MODULOR, en lo que los dos lados necesitan
   saber. Los NOMBRES son del panel y viven con las demás listas de Modulor;
   esto es lo que también hace falta en el hilo de audio, y por eso está aquí,
   delante de `WORKLET_SRC`, y se inyecta.

   `FIL_MOD_NT` — cuántas de las cuatro respuestas ofrece cada modelo, contando
   desde el principio. La usan Modulor y Filtr, cada uno con SU lista: la de
   Modulor es `MDL_FILTROS` y la de Filtr son los cuatro tipos del nodo nativo.
   Las dos dejan al final lo que no tiene todo el mundo —el PEINE en una, la
   NOTCH en la otra— y las dos ponen el paso bajo el primero, que es la única
   respuesta que tienen los cinco modelos, así que la misma cuenta vale para las
   dos. Raids no puede usarla y lleva máscara: allí el último hueco es DIRECTO,
   que no es una respuesta. Es un PREFIJO a propósito: el conmutador
   genérico recorre `sw` entero y lo comparten treinta dispositivos, así que
   recortarlo es pasarle una copia con `slice(0, n)` y eso obliga a que lo que
   no tiene todo el mundo esté al final de la lista. El peine sólo lo tiene el
   LIMPIO y por eso es el cuarto.

   `MDL_FMOD_POL` — cuáles tienen dos topologías. El LIMPIO encadena una o dos
   secciones; la escalera Moog sale por la etapa 2 o por la 4. El 303 es de
   cuatro polos y el MS-20 y el SEM de dos, por construcción: ahí el conmutador
   no aparece en vez de aparecer sin hacer nada.
   -------------------------------------------------------------------------- */
const FIL_MOD_NT = [4, 3, 1, 3, 3];
/* Raids, por posición de SU lista: paso bajo, paso alto, paso banda y DIRECTO.
   El 303 es un paso bajo y nada más —como el aparato—, pero DIRECTO lo conserva
   porque no es una respuesta del filtro, es no pasar por él. */
const RD_FMOD_OK = [
  [1, 1, 1, 1],   // LIMPIO
  [1, 1, 1, 1],   // MOOG · las tres salen de mezclar las tomas de la escalera
  [1, 0, 0, 1],   // 303
  [1, 1, 1, 1],   // MS-20
  [1, 1, 1, 1]    // SEM
];
const MDL_FMOD_POL = [1, 1, 0, 0, 0];
/* ----------------------------------------------------------------------------
   LATENCIA DE LOS DISPOSITIVOS, en lo que saben los dos lados. El hilo de
   audio la PRODUCE y el motor la COMPENSA (ver PDC), así que la cuenta tiene
   que ser una y la misma: si cada lado llevara la suya, el día que alguien
   cambie una la compensación se quedaría una muestra corta sin avisar.

   `WP_LAT` — el retardo del par de FIR ×6 (`WpUp` → `WpDown`), en muestras de
   la frecuencia base. MEDIDO, no deducido: 48 coeficientes a ×6 harían pensar
   en 47/6 = 7,83, pero el diezmador toma la fase que cae en 7 exactos y la
   respuesta del par es simétrica alrededor de 7,000. Lo usan Marps y el drive
   del Labstrip, y el Raids por dentro. `probar_pdc` lo vuelve a medir.

   `limMuestras(la, sr)` — la línea de look-ahead del Limitor. Entera: a 44,1 kHz
   5 ms son 220,5 muestras y la línea mide 221.
   -------------------------------------------------------------------------- */
const WP_LAT = 7;
/* `SOBRE8_LAT` y `SOBRE4_LAT` — las del sobremuestreador de la casa
   (`Sobre`), subida y bajada: 37 muestras a ×8 y 36 a ×4, exactas y medidas
   —las cascadas dan 36,875 y 35,75, y la etapa de arriba de bajada lleva un
   cero delante para redondear—. `probar_sobre` y el inventario de
   `probar_pdc` lo vuelven a medir. */
const SOBRE8_LAT = 37, SOBRE4_LAT = 36;
function limMuestras(la, sr) { return Math.max(8, Math.round(sr * Math.max(0.2, +la || 0) / 1000)); }
/* `maximLatencia(modo, sr)` — la de Maxim, en muestras: 36 del soft clip a ×4
   —lo pase o no: sin clip va por una línea igual—, 6 del detector de pico
   real —se use o no— y el look-ahead del MODO, redondeado como el worklet;
   MULTI suma su etapa final con su propio detector. Viaja al worklet por
   `WORKLET_SRC` con las tres constantes: la cuenta es una sola. */
const MX_W = [1.5, 5, 5, 5], MX_LL = 1.5, MX_TP = 6;
function maximLatencia(modo, sr) {
  const m = Math.max(0, Math.min(3, Math.round(+modo || 0))), ms = x => Math.max(1, Math.round(x * sr / 1000));
  return SOBRE4_LAT + MX_TP + ms(MX_W[m]) + (m === 3 ? MX_TP + ms(MX_LL) : 0);
}
