/* ============================================================================
   EL ENVOLTORIO: mandos, los dos canales y la red de seguridad. Los tres
   modelos son este mismo con otra cadena.
   ========================================================================== */
class SolPre {
  constructor(sr, Canal) {
    this.sr = sr;
    this.L = new Canal(sr); this.R = new Canal(sr);
    this.aSuave = 1 - Math.exp(-1 / (SOL_SUAVE * sr));
    this.p = { gan: 0, sal: 0 };
    this.gT = 1; this.oT = 1;
    this.reset();
  }
  reset() {
    this.L.reset(); this.R.reset();
    this.yL = 0; this.yR = 0; this.cuenta = 0;
    this.frio = true; this.g = this.gT; this.o = this.oT;
  }
  set(p) {
    if (p.gan !== undefined) this.p.gan = +p.gan;
    if (p.sal !== undefined) this.p.sal = +p.sal;
    this.gT = Math.pow(10, this.p.gan / 20); this.oT = Math.pow(10, this.p.sal / 20);
    if (this.frio) { this.g = this.gT; this.o = this.oT; }
  }
  paso(xL, xR) {
    this.frio = false;
    const a = this.aSuave;
    this.g += (this.gT - this.g) * a; this.o += (this.oT - this.o) * a;
    /* Los canales, por su `e` y `pasoE`: llamada así, `L.paso(x, g)` no se
       insertaba en línea y la muestra, la ganancia y la salida iban al montón,
       en cada muestra y canal (29-nov-2026). */
    const L = this.L, R = this.R, eL = L.e, eR = R.e;
    eL[0] = xL; eL[1] = this.g; L.pasoE(); this.yL = eL[2] * this.o;
    eR[0] = xR; eR[1] = this.g; R.pasoE(); this.yR = eR[2] * this.o;
    // red de seguridad: un NaN en un estado recursivo se queda a vivir en él
    if (++this.cuenta >= 128) {
      this.cuenta = 0;
      if (!this.L.sano() || !this.R.sano()) { this.L.reset(); this.R.reset(); }
    }
  }
}
class PreClaseA extends SolPre { constructor(sr) { super(sr, SolCanalA); } }
class PreDiscreto extends SolPre { constructor(sr) { super(sr, SolCanalD); } }
class PreConsola extends SolPre { constructor(sr) { super(sr, SolCanalC); } }

/* ============================================================================
   RETRAMP · VÁLVULA — a la manera del 610 de Universal Audio
   El previo de válvulas de Bill Putnam: DOS etapas de triodo en clase A, cada
   una con su realimentación negativa, y un transformador a cada lado. El
   modelo es el 610-B (el de los 2-610 y 6176) y, como segunda VOZ, el módulo
   610-A de las consolas de 1958.

       entrada ─► transformador de entrada ─► GANANCIA ─┐
         ┌──────────────────── ×4 ────────────────────────┘
         └► triodo 1 (12AX7, realimentado) ─► acoplo ─► NIVEL ─► triodo 2 (12AT7)
         ┌────────────────────────────────────────────────┘
         └► transformador de salida ─► SALIDA

   LO QUE LO HACE SONAR A ESO: el conmutador GAIN del aparato no es un
   atenuador. Cada paso de 5 dB es en parte menos realimentación alrededor del
   primer triodo, así que subirlo no sólo da más nivel: da más SUCIEDAD por
   cada dB de nivel (research/610.md §4.2; manual del 6176, p. 3). Y el LEVEL
   entre las dos válvulas decide cuál de las dos ensucia: GAIN arriba y LEVEL
   abajo es el color de la primera (segundo armónico, redondo); LEVEL arriba es
   el de la segunda, de rodilla más dura, que «se vuelve más agresivo» (§5.2).

   De dónde sale cada pieza (NOTAS.md tiene la tabla de lo medido):
   · La MÁQUINA —las dos etapas, la ley del conmutador (`kappa`, la parte de
     cada paso que es realimentación), los valores de las dos voces y el
     integrador del núcleo—: Noob CompressorLab (Ely Erin Fox, MIT o
     Apache-2.0), src/dsp/pre/stage.rs —`Stage::process_block`, `Voicing` B y
     A—, que sigue research/610.md §8.4–8.5.
   · El TRIODO: noob-electrical-components-small-signal-triode, `transfer`:
     T(v) = (S(v + b) − S(b)) / S'(b), S(v) = v / (1 + |v|^n)^(1/n) (Yeh, Abel
     y Smith, DAFx-07). En reposo da cero y su pendiente allí es 1 para
     cualquier sesgo b: el sesgo mueve la ASIMETRÍA, no la ganancia.
   · La ANTIDERIVADA (ADAA de primer orden, Parker, Zavalishin y Le Bivic,
     DAFx-16): la idea de Noob src/dsp/pre/adaa.rs, hecha de otra manera
     (cambios 1 y 3).
   · Los TRANSFORMADORES: `RaTrafo`, la pieza común (port del `Core` de
     noob-electrical-components-transformer), con los pasos altos de Noob.

   CAMBIOS contra Noob, con su porqué (medidos en medir.mjs):
   1. Primera válvula con rodilla n = 2 y no 2,5. Con n = 2 la antiderivada
      es cerrada, √(1 + p²), y el cociente de la ADAA se simplifica entero:
        (G(p) − G(q)) / (p − q) = (p + q) / (√(1 + p²) + √(1 + q²))
      Sin división por el paso, sin caso de «pasos demasiado cortos» y sin
      tabla: una raíz y una división por muestra, lo mismo que la curva sin
      antiderivada. Noob tabula la de n = 2,5 y necesita un umbral de 0,01
      que su propia investigación documenta como frágil (§8.6). El sesgo y el
      punto de 1 % de THD se recalibraron para n = 2 (abajo).
   2. ×4 con el sobremuestreador de la casa en vez de las etapas de Noob. SIN
      sobremuestrear, la ADAA sola NO basta: con un seno de 5 kHz a −6 dBFS y
      GANANCIA +12 el aliasing se queda en −56 dB (−45 sin ella), y además la
      ADAA a 48 kHz es, en su tramo lineal, un promedio de dos muestras:
      −4 dB a 10 kHz y −25 a 20 kHz con las dos válvulas. A ×4 el mismo caso
      da −92 dB (el suelo de la medida). Latencia: SOBRE4_LAT, y es de TODO
      RetrAmp. Ver `VAL_COMP` para lo que queda de aquella caída.
   3. La segunda válvula (n = 4) no tiene antiderivada elemental. El promedio
      de la curva sobre el tramo se hace sin tabla cuando el tramo es corto
      —que es casi siempre a ×4— y con la antiderivada en tabla sólo cuando es
      largo, donde el cociente está bien condicionado (ver VAL_MEDIO). Sin
      ADAA, a ×4, GANANCIA +24 aliasa a −54 dB; con ella, a −79.
   4. Un condensador de ACOPLO entre las dos válvulas (paso alto a 4 Hz), que
      Noob no tiene. La primera válvula, asimétrica, rectifica; en régimen esa
      continua apenas cambia nada (medido: la tapa el 2.º armónico de la
      propia primera válvula), pero tras un golpe fuerte el condensador tarda
      en descargarse y la segunda se queda un momento fuera de su punto: con
      GANANCIA +24 y NIVEL −14, los 20 ms que siguen a un golpe llevan 2,6 dB
      más de 2.º armónico y 4,8 más de 3.º, y a los 250 ms ya nada. Es el
      «bloqueo» de un amplificador de válvulas, en pequeño.
   5. El transformador de ENTRADA también satura (Noob sólo satura el de
      salida), con el doble de flujo que el de salida: sólo se nota con graves
      muy calientes en la entrada, porque la GANANCIA va detrás de él.
   6. Calibración de la casa: 0 VU = −18 dBFS RMS. Noob pone +22 dBu en el
      PICO de 0 dBFS; aquí +22 dBu es 0 dBFS RMS, así que todas las amplitudes
      de Noob van multiplicadas por √2.
   7. El conmutador GAIN se ofrece CONTINUO, como el mando del SOLO/610: la
      ley de Noob en dB vale para cualquier punto de −10 a +10, y los cinco
      pasos del aparato son cinco de sus valores. Fuera de ±10 la GANANCIA es
      nivel de entrada, sin tocar la realimentación: es lo que hacen en el
      aparato el selector Mic/Line y el pad.
   8. Sin ecualizador (los dos estantes del aparato): con los estantes a 0 dB
      el 610 es plano, así que no son su sonido sino un control de tono.
   9. Sin la AUTOPOLARIZACIÓN de Noob (el sesgo que se mueve con un seguidor
      de la señal, research §7.2). Probada y quitada: sólo se oye con la
      primera válvula a fondo —medido, +2,9 dB de 2.º armónico en un tono a
      −30 dBFS durante los 100 ms que siguen a un golpe con GANANCIA +34 y
      NIVEL −34; a 0 VU, −148 dBFS de diferencia— y costaba cerca de un
      quinto del modelo. El efecto que se oye tras un golpe ya lo da el
      acoplo del cambio 4.

   Una muestra estéreo por llamada, cada canal por su cuenta. Sin reservar
   memoria en `paso()`, sin ruido y sin azar. FASE y el paso alto los pone el
   anfitrión. `sano()`, una vez por bloque: la red de seguridad del estado.
   Piezas de la casa que usa: `Sobre` (y `SOBRE4_LAT`, que declara el
   anfitrión) y `RaTrafo`.
   ========================================================================== */

/* El recorrido del conmutador GAIN, ±10 dB en pasos de 5 (manual del 6176,
   p. 3). Dentro, cada dB de GANANCIA es (1 − kappa) dB de atenuación que se
   quita y kappa dB de realimentación que se quita; fuera, nivel a secas. */
const VAL_CONMUTADOR = 10;
/* El suavizado de los mandos: 10 ms, como los compresores de la casa. En el
   aparato GAIN es un conmutador y chasca; aquí es continuo y no tiene por qué. */
const VAL_SUAVE = 0.01;
/* El condensador de acoplo entre las válvulas (ver cambio 4). */
const VAL_ACOPLO_HZ = 4;
/* El factor al que corren las dos válvulas: `Sobre(4)`, ver cambio 2. Todo
   lo que va dentro (acoplo, corrector, caídas de agudos) se diseña a VAL_OS·sr. */
const VAL_OS = 4;
/* EL CORRECTOR DE LA ADAA. En su tramo lineal la ADAA de primer orden es el
   promedio de dos muestras, (1 + z⁻¹)/2: a ×4 cae 0,5 dB a 20 kHz por
   válvula. Eso no es del 610, y además depende de la frecuencia de muestreo
   —la misma caída a 96 kHz es la cuarta parte—: medido, 0,3 dB de diferencia
   a 15 kHz entre 48 y 96 kHz. Un filtro de dos coeficientes a ×4 detrás de la
   segunda válvula, (1 + c) − c·z⁻¹, la deshace a ±0,07 dB hasta 20 kHz a
   44,1, 48 y 96 kHz (c ajustado por mínimos cuadrados). La caída de agudos
   que sí es del aparato va aparte, con su número (`lpOut`). Lo que sube por
   encima de 24 kHz, hasta +5 dB en el Nyquist de ×4, lo quita `Sobre`. */
const VAL_COMP = 0.404;

/* LAS DOS VOCES, en unidades de la casa (amplitud de pico; un seno a 0 VU
   tiene pico 0,178). De Noob, `Voicing` B y A, con el ×√2 de la calibración,
   salvo donde se dice.
   · b1, b2: el sesgo de cada válvula. b1 es el de Noob (0,12 y 0,20) con n = 2
     en vez de 2,5: medido, el 2.º armónico gana al 3.º por 16 dB o más hasta
     el punto de 1 % (research §9.8 pide 6).
   · X1: dónde satura la primera válvula con el conmutador a 0. Calibrado como
     en Noob contra el SOLO/610 (1 % de THD con −12 dBu en el micro y la
     ganancia a tope: la etapa sale a +28 dBu) y medido aquí: 1,00 %. Leído en
     el 2-610 (entrada de micro máxima +3,5 dBu, con GAIN a 0) cae a 2,5 dB de
     lo mismo.
   · kappa: 0,8 en B (Noob; research proponía 0,5 sin dato que lo ancle), 0,7
     en A. Con 0,8, de −10 a +10 la primera válvula ensucia 16 dB más a la
     misma salida.
   · X2: el techo de la segunda válvula, justo encima de los +20 dBm de
     salida máxima del 6176 (Noob 0,8 → 1,131). A: 2 dB menos (0,63 en Noob).
     Las dos con rodilla n = 4: Noob pone 3,5 en la A; con 4 las dos comparten
     la tabla, y la A ya es más sucia por su sesgo y su techo.
   · Transformadores: paso alto de entrada de dos polos (7 Hz, Q 0,6 en B; 10
     en A), de salida de uno (6 Hz; 9 en A); integrador del núcleo a 10 Hz en
     las dos. Noob pone 16 en la A porque research §8.5 usa ese número a la
     vez para la caída de graves, que aquí llevan los pasos altos; con los
     dos cambios de la A juntos (+4 dB de flujo por el integrador y −6 dB de
     límite) su núcleo daba a 0 VU un 4 % a 30 Hz y un 2 % a 40 Hz: un bajo a
     nivel nominal ya roto. Con 10 Hz, 1 % y 0,37 %.
     Flujo del de salida: el `Core` de Noob (0,085, ×√2 = 0,12);
     medido, un 30 Hz a +18 dBu de salida da un 3,9 % sólo del núcleo
     (research §9.11: «alrededor del 3 %», 2–5 %) y con GANANCIA +6 un 30 Hz
     sale 3,7 veces más sucio que un 1 kHz al mismo nivel. Research pide
     además que a 0 VU le añada menos de 0,02 % a 30 Hz, y aquí son 0,10 %.
     Con 0,20 se cumplirían las dos cifras, pero entonces el tercer armónico
     del núcleo —su flujo va 70–76° por detrás de la señal a 30–40 Hz—
     anula a medias el de la segunda válvula, y con GANANCIA +10 un 30 Hz
     salía MENOS sucio que un 1 kHz (0,92 veces): lo contrario de «a +10 se
     satura, sobre todo en los graves» (Tape Op, research §5.2). La A, la
     mitad («el núcleo de acero y el UTC "ouncer"», research §8.5, como en
     Noob). El de entrada lleva el doble de flujo que el de salida
     (estimado: ver cambio 5).
   · lpIn, lpOut: la caída de agudos de los transformadores, un polo cada uno:
     en B sólo el de salida, a 50 kHz (research §8.4), −0,5 dB a 20 kHz, que
     cabe en los +0/−1 dB de 20 Hz a 20 kHz del 6176 con lo que se come
     `Sobre`; research ponía además 40 kHz en el de entrada, y los dos juntos
     se pasan de ese dB (la nota de Noob en `Voicing::in_hp`). En A, 22 y
     25 kHz (research §8.5): 2,5 dB más oscura a 15 kHz. */
const VAL_VOCES = [
  { b1: 0.12, X1: 63, kappa: 0.8, b2: 0.08, X2: 1.1314,
    hpIn: 7, qIn: 0.6, hpOut: 6, fNucleo: 10, flujoIn: 0.24, flujoOut: 0.12, lpIn: 0, lpOut: 50000 },
  { b1: 0.20, X1: 63, kappa: 0.7, b2: 0.12, X2: 0.891,
    hpIn: 10, qIn: 0.6, hpOut: 9, fNucleo: 10, flujoIn: 0.12, flujoOut: 0.06, lpIn: 22000, lpOut: 25000 },
];

/* LA SEGUNDA VÁLVULA, n = 4: S4(p) = p / (1 + p⁴)^(1/4), con dos raíces y sin
   `pow`. Su antiderivada no es elemental, así que va en tabla: G4 en 2048
   tramos de 0 a 16, integrada con Gauss de cinco puntos por tramo y leída con
   Hermite cúbico usando S4 en los nodos como derivada. Error máximo medido
   2,7e−11 (1,7e−12 con 4096; 4,3e−10 con 1024). Por encima de 16 la curva
   vale 1 a menos de 4e−6 y G4 sigue como una recta de pendiente 1. */
function valS4(p) { const p2 = p * p; return p / Math.sqrt(Math.sqrt(1 + p2 * p2)); }
const VAL_G4_U = 16, VAL_G4_N = 2048, VAL_G4_H = VAL_G4_U / VAL_G4_N, VAL_G4_IH = VAL_G4_N / VAL_G4_U;
const VAL_G4_S = new Float64Array(VAL_G4_N + 2);
const VAL_G4 = (() => {
  const G = new Float64Array(VAL_G4_N + 2), h = VAL_G4_H;
  const xg = [0, -0.5384693101056831, 0.5384693101056831, -0.906179845938664, 0.906179845938664];
  const wg = [0.5688888888888889, 0.4786286704993665, 0.4786286704993665, 0.2369268850561891, 0.2369268850561891];
  for (let i = 0; i <= VAL_G4_N + 1; i++) VAL_G4_S[i] = valS4(i * h);
  let acc = 0;
  for (let i = 1; i <= VAL_G4_N + 1; i++) {
    const m = (i - 0.5) * h; let s = 0;
    for (let k = 0; k < 5; k++) s += wg[k] * valS4(m + xg[k] * h / 2);
    acc += s * h / 2; G[i] = acc;
  }
  return G;
})();
function valG4(u) {
  const a = u < 0 ? -u : u;                                  // G4 es par
  if (a >= VAL_G4_U) return VAL_G4[VAL_G4_N] + (a - VAL_G4_U);
  const t = a * VAL_G4_IH, i = t | 0, f = t - i, f2 = f * f, f3 = f2 * f, h = VAL_G4_H;
  return (2 * f3 - 3 * f2 + 1) * VAL_G4[i] + (f3 - 2 * f2 + f) * h * VAL_G4_S[i]
    + (3 * f2 - 2 * f3) * VAL_G4[i + 1] + (f3 - f2) * h * VAL_G4_S[i + 1];
}
/* LOS TRES CAMINOS de la segunda válvula, según lo largo que sea el tramo Δ
   (en unidades de la curva) que recorrió la señal en una muestra a ×4:
   · hasta VAL_MEDIO, la curva en el punto medio: se separa del promedio
     exacto en Δ²/24·|T''|, y como la curva es casi recta hasta su rodilla,
     medido contra el camino de Gauss se queda a −120 dB con GANANCIA 0 y a
     −96 con +18. Es el camino de casi todas las muestras, y con él el modelo
     cuesta un 18 % menos que con Gauss en todas;
   · hasta VAL_TRAMO, Gauss de dos puntos, ½·[T(m − g·Δ) + T(m + g·Δ)] con
     g = √3/6: error del orden de Δ⁴/4320·|T''''|, 2e−7 con 0,1 (−133 dB);
   · por encima, el cociente de antiderivadas con la tabla, que ahí se
     equivoca como mucho en 3e−10: son los agudos fuertes.
   Noob usa el punto medio por debajo de 0,01 y el cociente por encima, con
   una tabla lineal mil veces menos precisa. */
const VAL_MEDIO = 0.02, VAL_TRAMO = 0.1, VAL_GAUSS = Math.sqrt(3) / 6;

/* El estado de un canal. */
class ValCanal {
  constructor(sr) {
    this.trIn = new RaTrafo(sr); this.trOut = new RaTrafo(sr);
    this.sobre = new Sobre(VAL_OS); this.b = new Float64Array(4);
    this.limpiar(0);
  }
  /* `b1`: el sesgo de la primera válvula, para dejar su ADAA en reposo. */
  limpiar(b1) {
    this.hi1 = 0; this.hi2 = 0;                 // paso alto de entrada (dos polos)
    this.trIn.reset(); this.trOut.reset(); this.sobre.limpiar();
    this.zLpIn = 0; this.zAc = 0; this.zCo = 0; this.zLpOut = 0; this.zHpOut = 0;
    this.v1 = 0; this.r1 = Math.sqrt(1 + b1 * b1);   // ADAA de la primera: la v anterior y √(1 + (v + b)²)
    this.v2 = 0; this.F2 = 0; this.F2ok = true;      // ADAA de la segunda: la v anterior y su F (si está al día)
  }
}

class PreValvula {
  constructor(sr) {
    this.sr = sr;
    this.p = { gan: 0, sal: 0, niv: 0, voz: 0 };
    this.aSuave = 1 - Math.exp(-1 / (VAL_SUAVE * sr));
    const g = Math.tan(Math.PI * VAL_ACOPLO_HZ / (VAL_OS * sr));
    this.gAc = g / (1 + g);
    this.c = [new ValCanal(sr), new ValCanal(sr)];
    this.yL = 0; this.yR = 0;
    this.vozN = -1;
    this.voz(0);
    this.reset();
    this.set(this.p);
  }
  reset() {
    for (const k of this.c) k.limpiar(this.V.b1);
    this.yL = 0; this.yR = 0;
    /* El primer `set` después de construir o de `reset` se aplica de golpe:
       si se deslizara desde los valores de fábrica, cada render empezaría con
       10 ms de rampa. */
    this.frio = true;
  }
  /* Todo lo que depende de la voz: se rehace sólo al cambiarla. */
  voz(n) {
    const V = VAL_VOCES[n], sr = this.sr, srO = VAL_OS * sr;
    this.V = V; this.vozN = n;
    const lp1 = (hz, fs) => { const g = Math.tan(Math.PI * Math.min(hz, 0.45 * fs) / fs); return g / (1 + g); };
    { const g = Math.tan(Math.PI * V.hpIn / sr), k = 1 / V.qIn;
      this.hk = k; this.ha1 = 1 / (1 + g * (g + k)); this.ha2 = g * this.ha1; this.ha3 = g * this.ha2; }
    this.gHpOut = lp1(V.hpOut, sr);
    this.gLpIn = V.lpIn > 0 ? lp1(V.lpIn, srO) : 0;
    this.gLpOut = lp1(V.lpOut, srO);
    // la primera válvula, n = 2: S(b) y 1/S'(b) = (1 + b²)^(3/2)
    const r = Math.sqrt(1 + V.b1 * V.b1);
    this.sb1 = V.b1 / r; this.ispb1 = r * r * r;
    // la segunda, n = 4: S4(b), 1/S4'(b) = (1 + b⁴)^(5/4) y G4(b)
    const b4 = V.b2 * V.b2 * V.b2 * V.b2;
    this.sb2 = valS4(V.b2); this.ispb2 = Math.pow(1 + b4, 1.25); this.gb2 = valG4(V.b2);
    for (const k of this.c) {
      k.trIn.set(V.fNucleo, V.flujoIn); k.trOut.set(V.fNucleo, V.flujoOut);
      // la ADAA se queda con el tramo de antes medido con la curva nueva
      const q = k.v1 + V.b1; k.r1 = Math.sqrt(1 + q * q); k.F2ok = false;
    }
  }
  /* La antiderivada de la segunda válvula, T2(v) = (S4(v+b) − S4(b)) / S4'(b),
     con la constante que la deja a cero en reposo. */
  F2(v) { return (valG4(v + this.V.b2) - this.gb2 - this.sb2 * v) * this.ispb2; }
  set(p) {
    for (const k in p) this.p[k] = +p[k];
    const q = this.p;
    const vz = q.voz >= 0.5 ? 1 : 0;
    if (vz !== this.vozN) this.voz(vz);
    const V = this.V;
    /* GANANCIA: el conmutador sube la ganancia de la etapa gs dB, y de ellos
       kappa·gs son realimentación que se quita, así que el punto de
       saturación de la etapa baja kappa·gs dB. Lo que pase de ±10 es nivel. */
    const gs = Math.max(-VAL_CONMUTADOR, Math.min(VAL_CONMUTADOR, q.gan));
    this.gInT = Math.pow(10, q.gan / 20);
    this.x1T = V.X1 * Math.pow(10, -V.kappa * gs / 20);
    this.nivT = Math.pow(10, q.niv / 20);
    this.salT = Math.pow(10, q.sal / 20);
    if (this.frio) { this.gIn = this.gInT; this.x1 = this.x1T; this.gNiv = this.nivT; this.gSal = this.salT; }
  }

  /* Un canal, una muestra. */
  canal(k, x) {
    const V = this.V;
    // --- transformador de entrada: la caída de graves y el núcleo ---
    const v3 = x - k.hi2, v1 = this.ha1 * k.hi1 + this.ha2 * v3, v2 = k.hi2 + this.ha2 * k.hi1 + this.ha3 * v3;
    k.hi1 = 2 * v1 - k.hi1; k.hi2 = 2 * v2 - k.hi2;
    const y = k.trIn.paso(x - this.hk * v1 - v2) * this.gIn;

    // --- las dos válvulas, a ×4 ---
    const bf = k.b;
    k.sobre.sube(y, bf);
    const X1 = this.x1, iX1 = 1 / X1, b1 = V.b1, sb1 = this.sb1, ispb1 = this.ispb1;
    const X2 = V.X2, iX2 = 1 / X2, b2 = V.b2, sb2 = this.sb2, ispb2 = this.ispb2;
    const gLi = this.gLpIn, gLo = this.gLpOut, gAc = this.gAc, niv = this.gNiv;
    for (let j = 0; j < VAL_OS; j++) {
      let u = bf[j];
      if (gLi > 0) { const w = (u - k.zLpIn) * gLi, o = w + k.zLpIn; k.zLpIn = o + w; u = o; }
      /* PRIMERA VÁLVULA con su ADAA cerrada: el promedio exacto de la curva
         sobre el tramo que recorrió la señal (ver cambio 1). */
      const v = u * iX1, p = v + b1, rp = Math.sqrt(1 + p * p);
      let a = X1 * ((p + k.v1 + b1) / (rp + k.r1) - sb1) * ispb1;
      k.v1 = v; k.r1 = rp;
      // acoplo (paso alto de un polo) y NIVEL
      { const w = (a - k.zAc) * gAc, o = w + k.zAc; k.zAc = o + w; a = (a - o) * niv; }
      /* SEGUNDA VÁLVULA: el promedio de la curva sobre el tramo (cambio 3). */
      const vv = a * iX2, d = vv - k.v2;
      let t;
      if (d <= VAL_MEDIO && d >= -VAL_MEDIO) {
        t = (valS4(0.5 * (vv + k.v2) + b2) - sb2) * ispb2;
        k.F2ok = false;
      } else if (d <= VAL_TRAMO && d >= -VAL_TRAMO) {
        const m = 0.5 * (vv + k.v2) + b2, h = VAL_GAUSS * d;
        t = (0.5 * (valS4(m - h) + valS4(m + h)) - sb2) * ispb2;
        k.F2ok = false;
      } else {
        /* F de la v anterior sólo si no está al día: se lee de la tabla sólo
           en los tramos largos, que son los agudos fuertes. */
        const Fa = k.F2ok ? k.F2 : this.F2(k.v2), F = this.F2(vv);
        t = (F - Fa) / d; k.F2 = F; k.F2ok = true;
      }
      k.v2 = vv;
      // el corrector de la ADAA y la caída de agudos del transformador
      let o2 = X2 * t;
      { const c = (1 + VAL_COMP) * o2 - VAL_COMP * k.zCo; k.zCo = o2; o2 = c; }
      { const w = (o2 - k.zLpOut) * gLo, o = w + k.zLpOut; k.zLpOut = o + w; bf[j] = o; }
    }
    let s = k.sobre.baja(bf);

    // --- transformador de salida: la caída de graves y el núcleo ---
    { const w = (s - k.zHpOut) * this.gHpOut, o = w + k.zHpOut; k.zHpOut = o + w; s -= o; }
    return k.trOut.paso(s) * this.gSal;
  }

  paso(xL, xR) {
    this.frio = false;
    const as = this.aSuave;
    this.gIn += (this.gInT - this.gIn) * as; this.x1 += (this.x1T - this.x1) * as;
    this.gNiv += (this.nivT - this.gNiv) * as; this.gSal += (this.salT - this.gSal) * as;
    this.yL = this.canal(this.c[0], xL);
    this.yR = this.canal(this.c[1], xR);
  }

  /* LA RED DE SEGURIDAD, una vez por bloque: un NaN en un estado recursivo se
     queda a vivir en él (conv.md, MyCrush). Si algo no es finito el canal
     vuelve a cero, que es un chasquido y no una pista muda. De paso, lo que
     ya es ruido de redondeo se pone a cero, para no arrastrar subnormales. */
  sano() {
    for (const k of this.c) {
      const s = k.hi1 + k.hi2 + k.zLpIn + k.zAc + k.zCo + k.zLpOut + k.zHpOut + k.v1 + k.r1 + k.v2 + k.F2 + k.trIn.phi + k.trOut.phi;
      if (!Number.isFinite(s)) { k.limpiar(this.V.b1); continue; }
      if (Math.abs(k.hi1) < 1e-30) k.hi1 = 0; if (Math.abs(k.hi2) < 1e-30) k.hi2 = 0;
      if (Math.abs(k.zAc) < 1e-30) k.zAc = 0; if (Math.abs(k.zHpOut) < 1e-30) k.zHpOut = 0;
      if (Math.abs(k.zLpIn) < 1e-30) k.zLpIn = 0; if (Math.abs(k.zLpOut) < 1e-30) k.zLpOut = 0;
      if (Math.abs(k.zCo) < 1e-30) k.zCo = 0;
    }
  }
}
/* ---- fin de los previos de RetrAmp ---- */

class BQ {
  constructor() { this.b0 = 1; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.z1 = [0, 0]; this.z2 = [0, 0]; }
  set(b0, b1, b2, a0, a1, a2) { this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; }
  peaking(f0, Q, g, sr) {
    const A = Math.pow(10, g / 40), w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
    const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
    this.set(1 + al * A, -2 * cs, 1 - al * A, 1 + al / A, -2 * cs, 1 - al / A);
  }
  shelf(f0, g, sr, high) {
    const A = Math.pow(10, g / 40), w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
    const cs = Math.cos(w), sn = Math.sin(w);
    const al = sn / 2 * Math.sqrt((A + 1 / A) * (1 / 0.9 - 1) + 2), t = 2 * Math.sqrt(A) * al;
    if (high) this.set(A * ((A + 1) + (A - 1) * cs + t), -2 * A * ((A - 1) + (A + 1) * cs), A * ((A + 1) + (A - 1) * cs - t),
      (A + 1) - (A - 1) * cs + t, 2 * ((A - 1) - (A + 1) * cs), (A + 1) - (A - 1) * cs - t);
    else this.set(A * ((A + 1) - (A - 1) * cs + t), 2 * A * ((A - 1) - (A + 1) * cs), A * ((A + 1) - (A - 1) * cs - t),
      (A + 1) + (A - 1) * cs + t, -2 * ((A - 1) + (A + 1) * cs), (A + 1) + (A - 1) * cs - t);
  }
  pass(f0, Q, sr, high) {
    const w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
    const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
    if (high) this.set((1 + cs) / 2, -(1 + cs), (1 + cs) / 2, 1 + al, -2 * cs, 1 - al);
    else this.set((1 - cs) / 2, 1 - cs, (1 - cs) / 2, 1 + al, -2 * cs, 1 - al);
  }
  /* Paso banda de PICO CONSTANTE: 0 dB en el centro sea cual sea la Q. Es la
     forma RBJ con `al` en los dos numeradores. La otra forma que circula, la
     de ganancia constante por energia, sube el centro al bajar la Q, y un
     detector que cambia de sensibilidad al tocar la anchura no sirve para
     poner un umbral: el mismo ajuste dispararia a otro nivel. */
  bandpass(f0, Q, sr) {
    const w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
    const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
    this.set(al, 0, -al, 1 + al, -2 * cs, 1 - al);
  }
  /* Allpass de segundo orden, la forma RBJ. Con Q 0,7071 es EXACTAMENTE la
     suma del paso bajo y el paso alto de un Linkwitz-Riley de cuarto orden
     —(1 − √2·s + s²)/(1 + √2·s + s²), y la transformada bilineal conserva la
     identidad—, en un biquad en vez de cuatro. Medido muestra a muestra contra
     la suma: 4·10⁻¹⁵ de diferencia. */
  allpass(f0, Q, sr) {
    const w = 2 * Math.PI * Math.min(f0, sr * .49) / sr;
    const cs = Math.cos(w), al = Math.sin(w) / (2 * Math.max(.05, Q));
    this.set(1 - al, -2 * cs, 1 + al, 1 + al, -2 * cs, 1 - al);
  }
  bypass() { this.set(1, 0, 0, 1, 0, 0); }
  proc(c, x) {
    const y = this.b0 * x + this.z1[c];
    this.z1[c] = this.b1 * x - this.a1 * y + this.z2[c];
    this.z2[c] = this.b2 * x - this.a2 * y;
    return y;
  }
}

const SP_DEF = {
  pre: 0,                                     // el PREVIO de la ENTRADA: ver STRIP_PREVIOS
  gain: 0, phase: 0, hp: 20, lp: 22000,
  gate: -80, punch: 0, sustain: 0,
  eqOn: 1, eqChar: 0, lowG: 0, lowF: 100, lowBell: 0,
  lmG: 0, lmF: 500, lmQ: 1, hmG: 0, hmF: 3000, hmQ: 1,
  hiG: 0, hiF: 10000, hiBell: 0,
  compOn: 1, model: 2, par: 0,
  scHp: 20,                                   // paso alto del disparo: de los tres modelos
  thr: 0, ratio: 4, atk: 10, rel: 200, makeup: 0, det: 0,       // BUS
  fIn: 0, fOut: 0, fAtk: 128, fRel: 235, fRat: 0,               // FET, `CompFet`
  oGan: 0, oRed: 45, oLim: 0,                                   // OPTO, `CompOptico`
  drive: 0, dchar: 30, out: 0
};
/* Lo que tarda un modelo del compresor en fundirse en otro cuando se cambia
   con el transporte en marcha (`cambiaModelo`). De golpe, el salto de ganancia
   entre dos modelos es un escalón en la onda, un chasquido: medido con un tono
   de 200 Hz a −6 dBFS dando la vuelta a los tres modelos, la segunda
   diferencia de la salida saltaba de 35 a 141 veces la del tono; con 20 ms de
   fundido se queda en 1,4 como mucho. */
const STRIP_XF = 0.02;

