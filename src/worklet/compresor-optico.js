/* ============================================================================
   COMPRESOR ÓPTICO · `CompOptico`, a la manera del LA-2A (Teletronix, 1962)
   Lo usan Compress (modelo ÓPTICO) y el Labstrip (su OPTO). Una muestra
   estéreo por llamada; el anfitrión pone la mezcla, ESCUCHAR y el medidor.

   NO ES UN COMPRESOR CON UMBRAL, RATIO, ATAQUE Y RELEASE. En el aparato no hay
   ninguno de esos cuatro mandos, y no porque estén escondidos: salen del
   circuito. Lo que hay es un DIVISOR de tensión cuya pata de abajo es una
   fotorresistencia de sulfuro de cadmio (la célula T4), iluminada por un panel
   electroluminiscente que enciende la propia SALIDA del compresor. Así que:
     · la curva estática es la del lazo —más salida, más luz, menos salida— y
       tiene la rodilla blandísima porque la ley de luz del panel es
       exp(−b/√V): pendiente cero al principio y ninguna esquina;
     · el ataque es lo que tarda la célula en conducir, y es MÁS RÁPIDO cuanto
       más luz le llega (un golpe fuerte ataca antes que uno flojo);
     · el release tiene DOS ETAPAS porque en la célula hay dos poblaciones de
       portadores: los libres, que se recombinan en decenas de milisegundos, y
       los ATRAPADOS, que vuelven a la banda despacio y mientras tanto la siguen
       haciendo conducir. Cuanto más rato y más fuerte ha comprimido, más
       trampas llenas y más larga la cola: esa es la «memoria» del LA-2A.

   DE DÓNDE SALE. El modelo es un port de Noob CompressorLab (Ely Erin Fox,
   MIT o Apache-2.0): `src/dsp/opto/model.rs` (`Compressor::process_block`,
   `calibrate`, `pr_gain`, `Divider`) y la célula de su crate hermano
   noob-electrical-components, `crates/noob-electrical-components-photocell/
   src/lib.rs` (`Cell::step`, `light_for`, `carriers_for`, `distortion`,
   `CellParams::GRAY`). Los números se han MEDIDO aquí contra lo publicado del
   aparato (ver `medir.mjs` y `NOTAS.md`), no se han dado por buenos. Lo que se
   ha cambiado del original está dicho en cada sitio; en corto:
     · sin etapa de válvula ni transformadores: con REDUCCIÓN a cero el
       original seguía metiendo 0,14 % de THD y un paso bajo a 40 kHz, y aquí
       un mando a cero no toca la señal (regla de la casa). La distorsión que
       el LA-2A tiene de verdad —la de la célula, que CRECE con la reducción—
       sí está;
     · sin R37 (el énfasis de agudos del disparo, un trimmer detrás): su
       trabajo, quitarle graves al disparo, lo hace ya el FILTRO DE DISPARO de
       la casa (`p.hp`), medido: con 300 Hz quita 6,4 dB de reducción a 100 Hz
       y 0,1 a 10 kHz, que es lo que la documentación pide al R37 girado del
       todo (6 a 12 dB y menos de 1). Un segundo mando para lo mismo sería un
       mando repetido. La inclinación FIJA del disparo sí está, porque es del
       panel y no de un mando;
     · un solo panel y una sola célula para los dos canales, con el disparo
       sumado a mono (regla de la casa y también del aparato: dos LA-2A se
       enlazan puenteando sus cadenas laterales);
     · la luz y la generación salen de UNA exponencial y seis productos, no
       de un `exp` y un `pow` (ver el paso de la célula), y la atenuación del
       divisor de una sola división (ver OPT_KAPPA). Medido contra las cuentas
       del original (transcritas en `medir.mjs` §0): lo mismo al redondeo;
     · dos constantes de la célula movidas, KGEN y TF0, para que la ratio
       llegue a la publicada sin perder los 10 ms de ataque (ver abajo).

   EL LAZO VA CON UNA MUESTRA DE RETRASO, como en el original: la atenuación de
   esta muestra es la que dejó la célula en la anterior. Con constantes de
   tiempo de milisegundos una muestra no se ve, y así el paso no necesita
   resolver ninguna ecuación implícita.

   EL MODELO NO SOBREMUESTREA, y no tiene latencia: lo corre a ×4 quien lo
   usa, con `CompSobre`. Lo único no lineal que llega al audio es la
   distorsión de la célula, y a fondo de reducción la célula deja pasar tan
   poco que casi no distorsiona: medido a la frecuencia base, un seno de
   5 kHz a fondo deja el aliasing en −111 dBc, y a 0 VU con cualquier
   reducción en −66. Donde sí asomaba es con poca reducción y MUCHO nivel: el
   mismo seno a 0 dBFS de pico con 10 dB de reducción plegaba su 5.º armónico
   a 19,1 kHz a −37 dBc (a 44,1 kHz; a 48 kHz, −50 a 13 kHz). A ×4, desde el
   3-oct-2026, lo plegado por debajo de 20 kHz queda en −91 dB a 44,1 kHz y
   en −100 a 48 (`probar_latencia_viva`). Está medido en `medir.mjs` §7 y §13.

   Nivel de referencia: 0 VU = −18 dBFS RMS, el de Waves para su LA-2A
   (`research/LA-2A.md` §2 y §7.3): la REDUCCIÓN se calibra para que un seno de
   1 kHz a ese nivel empiece a comprimir (1 dB) con el mando en 30.
   ========================================================================== */

/* El DIVISOR del atenuador, del esquema del manual de UA (fig. 5): R6 + R7 en
   serie (70,7 kΩ), y abajo la célula en paralelo con el potenciómetro de
   GAIN (100 kΩ). La célula va de 2 MΩ a oscuras a 500 Ω con toda la luz
   (Noob: `R_DARK`, `R_MIN`; los 500 Ω están ajustados a los 40 dB del
   aparato, no medidos en una T4, y su crate lo dice). Normalizado para que a
   oscuras la ganancia sea 1, el divisor entero se queda en
       A = 1 / (1 + κ·n)
   con n la conductancia de la célula de 0 a 1 y κ la constante de abajo:
   una división por muestra en vez de las cinco del original. Da 38,3 dB de
   reducción máxima, los mismos que el original. */
const OPT_R_SERIE = 70.7e3, OPT_R_POT = 100e3, OPT_R_OSC = 2e6, OPT_R_LUZ = 500;
const OPT_KAPPA = (() => {
  const kG = 1 / OPT_R_LUZ - 1 / OPT_R_OSC;             // conductancia de n = 1, en siemens
  return OPT_R_SERIE * kG / (1 + OPT_R_SERIE * (1 / OPT_R_OSC + 1 / OPT_R_POT));
})();

/* LA CÉLULA T4, la «Gray» de Noob (`CellParams::GRAY`), en segundos:
     OPT_TF0  ataque a luz tenue; con luz se acorta, τ/(1 + luz/OPT_LA)
     OPT_TR1  primera etapa del release: recombinación de los libres
     OPT_TT0  segunda etapa con las trampas vacías; llenas, ×(1 + OPT_KM)
     OPT_CAP  captura de libres por las trampas, por segundo
     OPT_KGEN portadores generados con toda la luz (satura en 1)
     OPT_TU   el panel: el fósforo más el driver, un polo sobre |disparo|
   La luz del panel es la ley de Alfrey-Taylor, L = exp(−b/√u), con b = 5, y
   la conductancia sigue a la luz con el γ de las CdS, 0,7 (0,6-0,9 en las
   hojas de datos; Noob `CELL_GAMMA`). Con esos dos números, L^γ = exp(−3,5/√u)
   y L = exp(−5/√u) son potencias 7 y 10 de UNA misma e = exp(−0,5/√u): si se
   toca b o γ, hay que rehacer esas potencias en `paso()`.

   DOS CAMBIOS sobre la «Gray», los dos medidos:
     · OPT_KGEN 7 → 30. Es la ÚNICA constante que mueve la ratio: derivando
       el lazo en equilibrio sale  ratio − 1 ≈ ½·ln(KGEN/n)·κn/(1 + κn),
       donde b, γ y la calibración se cancelan. Con 7 la ratio en COMPRIMIR
       se quedaba en 2,2-2,6:1 entre 6 y 20 dB de reducción; lo publicado es
       «unos 3:1» (UA; y 3:1 medido por un usuario de Gearspace) y «unos 4:1»
       (Yu y Fazekas, ajustado sobre grabaciones de un LA-2A). Con 30, 2,8 a
       3,2:1. Noob no le da fuente a su 7.
     · OPT_TF0 0,040 → 0,056. Con más generación el lazo ataca antes (7 ms
       de 63 %); con 56 ms vuelve a los 10 ms de la hoja del aparato. El
       release no se entera: depende de la conductancia, no de la luz. */
const OPT_TF0 = 0.056, OPT_LA = 0.05, OPT_TR1 = 0.060, OPT_TT0 = 0.5, OPT_KM = 12;
const OPT_CAP = 1 / 0.3, OPT_KGEN = 30, OPT_TU = 0.001;

/* LA CADENA LATERAL (Noob `model.rs`):
     · la REDUCCIÓN es ganancia de disparo, 0,55 dB por paso (el recorrido de
       umbrales que ajustaron Yu y Fazekas sobre el aparato, `research` §4.4),
       y por debajo de 12 se funde a nada: con el mando a 0 no comprime a
       ningún nivel (`pr_gain`);
     · se calibra para que con 30 un seno de 1 kHz a 0 VU se lleve 1 dB
       (`calibrate`; `research` §7.3);
     · la válvula del disparo se queda sin recorrido a 10 veces la tensión
       del umbral (`V_SAT_OVER_ONSET`): eso topa la reducción máxima;
     · el panel ilumina más con los agudos —su brillo crece con la
       frecuencia y el driver le ve la capacidad—: una inclinación FIJA de
       −4 dB por debajo de 300 Hz y +3 dB por encima de 3 kHz. Medido: un
       seno de 10 kHz se lleva 3,9 dB más de reducción que uno de 100 Hz al
       mismo nivel, y PRR midió en un aparato 10 contra 14 (GroupDIY).
   OPT_BETA es cuánta ENTRADA mete LIMITAR en el disparo: R7/(R6 + R7) del
   esquema, 2,7k/70,7k = 0,038. Noob la subió a 0,09 para pasar una prueba
   suya (4 dB más que COMPRIMIR a 20 dB de reducción) que no sale de ninguna
   medida del aparato; aquí se queda la del esquema, y lo que da está medido
   en `medir.mjs` y contado en NOTAS. */
const OPT_DB_PASO = 0.55, OPT_RED_CAL = 30, OPT_GR_CAL = 1, OPT_VSAT = 10;
const OPT_BETA = 2.7 / 70.7;
const OPT_VU = Math.pow(10, -18 / 20) * Math.SQRT2;    // pico de un seno a 0 VU
const OPT_MEDIA_SENO = 2 / Math.PI;                    // media de |sen|

/* LA DISTORSIÓN DE LA CÉLULA (Noob photocell `distortion`): una
   fotorresistencia no es lineal con la tensión que tiene encima, así que
   distorsiona —impar, sobre todo tercer armónico— y más cuanto más trabaja:
       y = v·(1 − k·(1 − A)·q²/(1 + q²)),  q = v/v0
   A oscuras (A = 1) es la identidad EXACTA. k no puede pasar de 8/9 o la
   curva se dobla sobre sí misma (lo demuestra el crate). Medido aquí: 0,84 %
   de THD con 6 dB de reducción a 0 VU; el aparato da 0,9 a 4,2 % (Moore,
   Huddersfield, seis unidades) y 1,4 % a 10 dB (GroupDIY). */
const OPT_DIST_K = 0.6, OPT_DIST_V0 = 0.25;

/* Respuesta exacta de un polo `a` (el de `y += a·(x − y)`) a `f` Hz, para la
   calibración. La del original (`Shelf::gain`) sumaba los módulos de las dos
   bandas del estante como si estuvieran en cuadratura: a 1 kHz daba la
   inclinación 0,13 dB más alta de lo que es, y la calibración se corría eso.
   Devuelve [re, im]. */
function optPolo(a, f, sr) {
  const w = 2 * Math.PI * f / sr, b = 1 - a;
  const dr = 1 - b * Math.cos(w), di = b * Math.sin(w), d2 = dr * dr + di * di;
  return [a * dr / d2, -a * di / d2];
}

class CompOptico {
  constructor(sr) {
    this.sr = sr; this.dt = 1 / sr;
    this.aU = 1 - Math.exp(-this.dt / OPT_TU);
    this.iTF0 = 1 / OPT_TF0; this.iTR1 = 1 / OPT_TR1;
    // la inclinación fija: dos estantes de un polo
    this.aT1 = 1 - Math.exp(-2 * Math.PI * 300 / sr); this.gT1 = Math.pow(10, -4 / 20);
    this.aT2 = 1 - Math.exp(-2 * Math.PI * 3000 / sr); this.gT2 = Math.pow(10, 3 / 20);
    this.aZ = 1 - Math.exp(-1 / (0.005 * sr));        // 5 ms para la ganancia de salida
    this.iV0 = 1 / OPT_DIST_V0;
    this.calibrar();
    this.gOut = 1; this.gRed = 0; this.beta = 0; this.aHp = 1;
    this.red = -1; this.hpHz = -1;
    this.yL = 0; this.yR = 0; this.det = 0;
    this.reset();
    this.set({ oGan: 0, oRed: 45, oLim: 0, hp: 20 });      // los de fábrica (NOTAS)
    this.gz = this.gOut;
  }

  /* Lo que hace falta de disparo para que la REDUCCIÓN en OPT_RED_CAL dé
     OPT_GR_CAL dB con un seno de 1 kHz a 0 VU en COMPRIMIR. Se resuelve
     hacia atrás, sin iterar: la reducción pide una conductancia, la
     conductancia una luz y la luz una tensión en el panel. Todo lo demás
     cuelga de las constantes, así que tocarlas mantiene la calibración. */
  calibrar() {
    const A = Math.pow(10, -OPT_GR_CAL / 20);
    const n = (1 / A - 1) / OPT_KAPPA;                 // conductancia
    const e = Math.pow(n / OPT_KGEN, 1 / 7);           // e^7 = n / KGEN
    const u = Math.pow(-0.5 / Math.log(e), 2);         // e = exp(−0,5/√u)
    // la inclinación a 1 kHz, exacta
    const [r1, i1] = optPolo(this.aT1, 1000, this.sr), [r2, i2] = optPolo(this.aT2, 1000, this.sr);
    const g1r = 1 + (this.gT1 - 1) * r1, g1i = (this.gT1 - 1) * i1;               // estante bajo
    const g2r = this.gT2 + (1 - this.gT2) * r2, g2i = (1 - this.gT2) * i2;        // estante alto
    const t1k = Math.hypot(g1r, g1i) * Math.hypot(g2r, g2i);
    const media = OPT_MEDIA_SENO * OPT_VU * A * t1k;  // |disparo| medio a ganancia 1
    this.g0 = 20 * Math.log10(u / media) - OPT_DB_PASO * OPT_RED_CAL;
    this.vSat = OPT_VSAT * u / OPT_MEDIA_SENO;
  }

  reset() {
    this.a = 1;                    // atenuación del divisor, 1 = sin reducción
    this.u = 0; this.nf = 0; this.nt = 0;
    this.hp1 = 0; this.hpY = 0; this.l1 = 0; this.l2 = 0;
    this.gz = this.gOut;
  }

  /* oGan  GANANCIA, dB de salida (−12 … +30)
     oRed  REDUCCIÓN, 0 … 100: cuánto se empuja el panel
     oLim  0 COMPRIMIR · 1 LIMITAR
     hp    filtro de disparo, Hz (20 … 800), el de toda la casa
     Acepta el objeto entero o sólo lo que cambia. */
  set(p) {
    if (p.oGan !== undefined) this.gOut = Math.pow(10, +p.oGan / 20);
    if (p.oRed !== undefined && +p.oRed !== this.red) {
      const r = this.red = +p.oRed;
      const fin = r <= 0 ? 0 : r >= 12 ? 1 : r / 12;
      this.gRed = Math.pow(10, (this.g0 + OPT_DB_PASO * r) / 20) * fin * fin;
    }
    if (p.oLim !== undefined) this.beta = +p.oLim > 0.5 ? OPT_BETA : 0;
    if (p.hp !== undefined && +p.hp !== this.hpHz) {
      this.hpHz = +p.hp;
      // el mismo paso alto de un polo que el disparo de `CompProcessor`
      this.aHp = 1 / (1 + Math.max(10, this.hpHz) * 2 * Math.PI / this.sr);
    }
  }

  /* Una muestra. `clave` es el disparo externo ya sumado a mono. */
  paso(xL, xR, clave, hayClave) {
    const a = this.a;
    let yL = xL * a, yR = xR * a;
    if (a < 1) {
      // la célula distorsiona sólo cuando conduce, y en proporción
      const kc = OPT_DIST_K * (1 - a);
      let q = yL * this.iV0; q *= q; yL *= 1 - kc * q / (1 + q);
      q = yR * this.iV0; q *= q; yR *= 1 - kc * q / (1 + q);
    }

    /* EL DISPARO. En COMPRIMIR es la salida del divisor —realimentación
       pura—; en LIMITAR se toma entre R6 y R7 y lleva además un 3,8 % de la
       entrada, que con poca reducción no pesa nada y con mucha manda: la
       ratio sube justo donde se aprieta. Con clave externa, la clave entera. */
    let s;
    if (hayClave) s = clave;
    else {
      const m = 0.5 * (yL + yR);
      s = m + this.beta * (0.5 * (xL + xR) - m);
    }
    const xh = this.aHp * (this.hpY + s - this.hp1);
    this.hp1 = s; this.hpY = xh; this.det = xh;

    // la válvula del disparo se queda sin recorrido (`tanhR`, la de la casa)
    let v = xh * this.gRed;
    if (v !== 0) v = this.vSat * tanhR(v / this.vSat);
    // la inclinación del panel: estante bajo y estante alto de un polo
    this.l1 += this.aT1 * (v - this.l1); v += (this.gT1 - 1) * this.l1;
    this.l2 += this.aT2 * (v - this.l2); v = this.gT2 * v + (1 - this.gT2) * this.l2;

    // EL PANEL: rectifica y suaviza (fósforo + driver)
    let u = this.u + this.aU * ((v < 0 ? -v : v) - this.u);
    if (!(u > 1e-12)) u = 0;          // también se come un NaN
    this.u = u;

    /* LA CÉLULA (Noob `Cell::step`, Euler explícito, como el original: la
       constante más corta, el ataque a plena luz, es 2,7 ms, 128 muestras).
       Con todo a cero no hay nada que calcular.
       El panel no se enciende por debajo de u = 0,0125 —veinte dB por debajo
       del umbral—: ahí la generación sería menor que 1e-12. El original
       cortaba en 1e-6; aquí, entre 1e-6 y 0,0125 las potencias de `e` caerían
       en SUBNORMALES, que la CPU hace despacio. Contra el lazo del original
       (`medir.mjs` §0) la diferencia es de 2e-10 dB. */
    let nf = this.nf, nt = this.nt;
    if (u !== 0 || nf !== 0 || nt !== 0) {
      let luz = 0, gen = 0;
      if (u > 0.0125) {
        const e = Math.exp(-0.5 / Math.sqrt(u)), e2 = e * e, e3 = e2 * e, e7 = e3 * e2 * e2;
        gen = OPT_KGEN * e7;           // L^γ = e^7
        luz = e7 * e3;                 // L   = e^10
      }
      const ir = gen > nf ? this.iTF0 * (1 + luz / OPT_LA) : this.iTR1;
      const cap = OPT_CAP * nf * (1 - nt);
      const des = nt / (OPT_TT0 * (1 + OPT_KM * nt));
      nf += this.dt * ((gen - nf) * ir - cap + des);
      nt += this.dt * (cap - des);
      // recortar a 0..1 con comparaciones: un NaN cae a 0 en vez de quedarse
      nf = nf > 1e-12 ? (nf < 1 ? nf : 1) : 0;
      nt = nt > 1e-12 ? (nt < 1 ? nt : 1) : 0;
      this.nf = nf; this.nt = nt;
      this.a = 1 / (1 + OPT_KAPPA * nf);
    }

    this.gz += this.aZ * (this.gOut - this.gz);
    this.yL = yL * this.gz; this.yR = yR * this.gz;
  }

  /* La reducción actual, en dB positivos. Es un `get` para no pagar un
     logaritmo por muestra si nadie lo lee: el medidor puede quedarse con el
     mínimo de `this.a` del bloque y convertirlo una vez. */
  get gr() { return this.a < 1 ? -20 * Math.log10(this.a) : 0; }

  /* Red de seguridad de la casa: el anfitrión la llama UNA vez por bloque.
     Los estados de la célula ya se limpian solos en `paso()`; los de los
     filtros del disparo no, y un NaN ahí dejaría el compresor mudo de
     reducción para siempre sin que nada lo dijera. */
  sano() {
    if (!(Number.isFinite(this.hpY) && Number.isFinite(this.hp1) &&
          Number.isFinite(this.l1) && Number.isFinite(this.l2) &&
          Number.isFinite(this.a) && Number.isFinite(this.gz))) {
      const g = this.gOut; this.reset(); this.gz = g;
    }
  }
}
/* ---- fin de los compresores FET y ÓPTICO ---- */

/* ----------------------------------------------------------------------------
   FET Y ÓPTICO A ×4 · `CompSobre(Modelo, sr)`
   Envuelve un modelo —`CompFet` o `CompOptico`— y lo corre a cuatro veces la
   frecuencia de muestreo con el sobremuestreador de la casa: se suben la
   señal y la clave, el modelo da cuatro pasos y se bajan su salida y —sólo
   con ESCUCHAR, `conDet`— lo que oye su detector. Hace falta porque la
   ganancia de un compresor rápido se mueve DENTRO del ciclo de la señal, y
   esa multiplicación hace armónicos que se plegaban. Medido con un seno de
   5 kHz, lo plegado por debajo de 20 kHz contra la fundamental: el FET en
   TODOS con ataque y release al mínimo, −58 dB a 48 kHz y −58 a 44,1; el
   ÓPTICO con poca reducción y el seno a 0 dBFS de pico, −52 y −47. A ×4, −70
   y −72 el FET y −100 y −91 el ÓPTICO (`probar_latencia_viva`). Cuesta unas
   cinco veces más: en torno al 5 % de un núcleo por instancia. Va FUERA del texto
   que copia `compModelos()`: la curva del Labstrip se calcula con el modelo a
   pelo, que es el mismo.
   Lo que devuelve —`yL`, `yR`, `det`— sale SOBRE4_LAT muestras tarde, y
   quien lo use lo declara (`compLatencia`, `stripLatencia`) y retrasa lo
   mismo su vía seca. `gr` y `a` son los del modelo, los peores de los cuatro
   pasos. Una muestra estéreo por llamada, la misma forma que los modelos, así
   que sus anfitriones no cambian de forma de llamarlos.
   -------------------------------------------------------------------------- */
class CompSobre {
  constructor(Modelo, sr) {
    this.m = new Modelo(4 * sr);
    // subida de L, R y la clave; bajada de L, R y el detector
    this.sb = [0, 1, 2, 3, 4, 5].map(() => new Sobre(4));
    this.b = [0, 1, 2, 3, 4, 5].map(() => new Float64Array(4));
    this.yL = 0; this.yR = 0; this.det = 0; this.gr = 0; this.a = 1;
  }
  set(p) { this.m.set(p); }
  reset() {
    this.m.reset();
    for (const o of this.sb) o.limpiar();
    this.yL = 0; this.yR = 0; this.det = 0; this.gr = 0; this.a = 1;
  }
  sano() { if (this.m.sano) this.m.sano(); }
  /* `conDet`: bajar también lo que oye el detector. Sólo hace falta para
     ESCUCHAR, y es una sexta parte de la cuenta. */
  paso(xL, xR, clave, hayClave, conDet) {
    const S = this.sb, B = this.b, m = this.m;
    S[0].sube(xL, B[0]); S[1].sube(xR, B[1]);
    if (hayClave) S[2].sube(clave, B[2]);
    let gr = 0, a = 1;
    for (let j = 0; j < 4; j++) {
      m.paso(B[0][j], B[1][j], hayClave ? B[2][j] : 0, hayClave);
      B[3][j] = m.yL; B[4][j] = m.yR; B[5][j] = m.det;
      if (m.gr > gr) gr = m.gr;
      if (m.a < a) a = m.a;
    }
    this.yL = S[3].baja(B[3]); this.yR = S[4].baja(B[4]);
    this.det = conDet ? S[5].baja(B[5]) : 0;
    this.gr = gr; this.a = a;
  }
}

