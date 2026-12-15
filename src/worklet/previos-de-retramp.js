/* ============================ PREVIOS DE RETRAMP ============================
   Los cuatro previos de micro de la casa: `PreClaseA` (a la manera del Neve
   1073), `PreDiscreto` (del API 312), `PreValvula` (del 610 de Universal
   Audio) y `PreConsola` (de un canal SSL), con la pieza que comparten,
   `RaTrafo`, el transformador. Los usan RetrAmp y la ENTRADA del Labstrip.
   Todos corren a ×4 con `Sobre(4)`: la antiderivada sola no bastaba —medido,
   −56 dB de aliasing en la válvula y hasta 25 dB menos a 20 kHz—, así que
   quien los use declara `SOBRE4_LAT`. Por canal, sin reservar memoria en
   `paso()`.
   ========================================================================== */
/* ============================================================================
   EL TRANSFORMADOR DE AUDIO · `RaTrafo`, la pieza común de los previos de RetrAmp
   Port de noob-electrical-components-transformer (Ely Erin Fox, MIT o
   Apache-2.0): `Core` —la ley del núcleo— y la máquina que lo rodea en
   noob-compressorlab, src/dsp/pre/stage.rs: el flujo es la señal pasada por un
   paso bajo de un polo a `integradorHz` —la integral de la tensión, con fugas—
   y lo que el núcleo no puede llevar se le RESTA a la señal:
       φ = LP(x),  y = x − exceso(φ),  exceso(φ) = φ − L·u/(1 + |u|^4)^(1/4),  u = φ/L
   Por eso la saturación del hierro llega primero a los graves: con la misma
   amplitud, una nota baja mete mucho más flujo que una alta. NO es un modelo
   de histéresis —no hay memoria del núcleo ni lazos menores—; es lo que se oye
   en un previo: que el transformador satura por flujo, no por nivel.
   `set(integradorHz, limite)`: el polo del integrador y el flujo que el núcleo
   aguanta, en las unidades de la señal que entra. Los valores de cada previo
   los pone el previo. La caída de graves lineal del transformador (su
   inductancia magnetizante) NO está aquí: es un paso alto que pone el previo.
   Sin reservar memoria en `paso()`. `x^4` y la raíz cuarta, con productos y
   dos `sqrt`: sin `pow` por muestra.
   ========================================================================== */
class RaTrafo {
  constructor(sr) { this.sr = sr; this.phi = 0; this.a = 0; this.lim = 1; this.set(10, 0.085); }
  set(integradorHz, limite) {
    this.a = 1 - Math.exp(-2 * Math.PI * Math.max(0.1, integradorHz) / this.sr);
    this.lim = Math.max(1e-6, limite);
  }
  reset() { this.phi = 0; }
  exceso(f) {
    const u = f / this.lim, u2 = u * u;
    return f - this.lim * u / Math.sqrt(Math.sqrt(1 + u2 * u2));
  }
  paso(x) {
    const phi = this.phi + this.a * (x - this.phi);
    this.phi = phi > 1e-30 || phi < -1e-30 ? phi : 0;       // sin subnormales
    return x - this.exceso(phi);
  }
}

/* ============================================================================
   RETRAMP · LOS TRES PREVIOS DE ESTADO SÓLIDO — CLASE A, DISCRETO y CONSOLA
   `PreClaseA` (a la manera del Neve 1073), `PreDiscreto` (del API 312) y
   `PreConsola` (de un canal SSL 4000 E). Una muestra estéreo por llamada, cada
   canal por su cuenta y el estado de los dos en la misma clase; la salida
   queda en `this.yL`/`this.yR`. Mandos: `gan` (GANANCIA, dB) y `sal` (SALIDA,
   dB), nada más: ninguno de los tres tiene un conmutador que haga algo que no
   hagan esos dos. FASE y el paso alto los pone el anfitrión.

   CALIBRACIÓN. 0 VU = +4 dBu = −18 dBFS RMS: 0 dBFS RMS son +22 dBu y un seno
   de pico 1, +19 dBu. Con GANANCIA a 0 y material a 0 VU el previo está en su
   punto de trabajo y sale al mismo nivel (±0,06 dB medido). GANANCIA sube el
   nivel DENTRO del previo —el conmutador de ganancia del aparato con la misma
   fuente— y SALIDA es un atenuador detrás de todo. Cada uno recorta donde lo
   publica su fabricante (1 % de THD a 1 kHz, medido): el 1073 a +27,9 dBu, el
   312 a +31,1 y el canal SSL a +27,1.

   LO QUE LOS DISTINGUE (medir.mjs; NOTAS.md tiene la tabla contra las fuentes):
     · CLASE A — dos transformadores Marinair (31267 de entrada de línea,
       LO1166 de salida) y amplificadores de un transistor en clase A (BA283).
       Segundo armónico abajo y segundo y tercero casi iguales a +20 dBu; el
       codo más ANCHO (5,7 dB de nivel del 0,3 al 3 % de THD) y, empujado,
       mucho par (2.º a 9 dB del 3.º con un 5 %). Es el que satura graves: a
       +24 dBu, 40 Hz sale con 3,2 veces la THD de 1 kHz.
     · DISCRETO — el operacional discreto 2520 con salida en clase AB y el
       transformador de salida 2503. Más margen (+31 dBu), codo más duro
       (3,1 dB), impares (2.º a 14 dB del 3.º con un 5 %) y el rastro de la
       clase AB: a −16 dBu la THD es seis veces la de 0 VU.
     · CONSOLA — circuito integrado (NE5534) y sin transformador en la línea:
       0,01 % a 3 dB de su recorte, codo casi vertical (1,6 dB), sólo impares.
       Plano en graves y el único que sube arriba (+0,22 dB a 20 kHz).

   DE DÓNDE SALE CADA COSA:
   · Airwindows Channel9 (Chris Johnson, MIT), plugins/LinuxVST/src/Channel9/
     Channel9Proc.cpp. Tiene voces Neve, API y SSL, y lo que cambia entre ellas
     son tres cosas —la curva de saturación es la misma para las cinco—:
       - el «dieléctrico» (`iirSampleLA/LB` con `dielectricScale`): un paso
         alto de acoplo cuyo corte se mueve con la propia señal, a·|1 − x·d|.
         Es su reajuste de graves: segundo armónico que sube 1 dB por dB y 6 dB
         por octava hacia abajo; y como el condensador RECTIFICA (la media de
         a·(1 − x·d)·x no es cero), con el previo empujado corre el punto de
         trabajo de la etapa siguiente. SE PORTA, con otros números: con los
         suyos —corte de 20 Hz, d = 1/5 en su escala— el 1073 daría un 2.º a
         −33 dB a 50 Hz y +20 dBu, y AMS publica 0,07 % (−63). Y con un solo
         estado: Channel9 alterna dos, que suman lo mismo que uno con la mitad
         de coeficiente más un resto en Nyquist;
       - el filtro ULTRASÓNICO con resonancia en el corte (`biquadA/B`): dos
         secciones con Q áureas, 1,618 y 0,618, cuyo producto es 1: 0 dB justo
         en el corte y una loma por debajo. SE PORTA TAL CUAL sólo en el SSL,
         subido de 23 a 80 kHz para que la loma se quede en lo que permite su
         especificación a 20 kHz. Al 1073 y al 312 sus respuestas medidas les
         dan caída y no loma: llevan un paso bajo de dos polos sin resonancia;
       - el recorte de PENDIENTE (`threshold`, `clamp`), que NO se porta: con
         sus umbrales, en esta calibración, un seno a +20 dBu sale con un
         12,6 % de THD+N a 5 kHz en la voz Neve (59 % a 10 kHz; API y SSL, 40 y
         30 % a 10 kHz), y AMS publica 0,07 % hasta 10 kHz. Con el umbral de un
         amplificador de verdad no actuaría antes del recorte.
   · Los transformadores: `RaTrafo` (la pieza común de RetrAmp, port de
     noob-electrical-components-transformer). Satura por FLUJO: el mismo
     nivel mete mucho más hierro con una nota grave que con una aguda.
   · El codo de los amplificadores: S(v) = v / (1 + |v|^n)^(1/n) con sesgo,
     T(x) = s·(S(x/s + b) − S(b)) / S'(b), la ley que Noob usa para el triodo
     (noob-electrical-components-small-signal-triode, de Yeh, Abel y Smith,
     DAFx-07). Aquí n no es de válvula: es lo que le queda de realimentación
     al amplificador cerca del raíl —4 en el 1073, 8 en el 312, 16 en el SSL,
     con dos, tres y cuatro raíces— y b es la asimetría de la clase A.
   · Los números de cada aparato: AMS Neve (1073N, 1073DPA), API (312), SSL
     (manual del XLogic E Signature Channel, que reproduce el canal E) y las
     reseñas técnicas de Sound On Sound (1073LB, BAE 1073 DMP, API 312). Cada
     constante dice cuál.

   SOBREMUESTREO. El amplificador y el ultrasónico corren a ×4 con `Sobre(4)`;
   los transformadores, los acoplos y el cruce de la clase AB, a la frecuencia
   base: sólo mueven graves, o sólo un error de 1e-5. Sin sobremuestrear el
   criterio de RetrAmp (5 kHz a −6 dBFS con GANANCIA +12) ya se cumple, entre
   −84 y −110 dB, pero con +18 el recorte del SSL pliega a −34 dB y con +24 los
   tres se quedan entre −27 y −44; a ×4, −167 · −116 · −167 dB con +12 y
   −148 · −117 · −60 con +24. La antiderivada sola (ADAA) no sirve a la
   frecuencia base: en su tramo lineal es la media de dos muestras y a 48 kHz
   se come 11,5 dB a 20 kHz. LATENCIA: `SOBRE4_LAT` muestras, que ya es la de
   todo RetrAmp porque la VÁLVULA también corre a ×4. `SOL_OS = 1` existe sólo
   para que medir.mjs mida la alternativa.
   Piezas de la casa que usa: `Sobre`, `tanhR`, `RaTrafo`.
   ========================================================================== */
const SOL_OS = 4;
/* Los mandos se deslizan en 10 ms, como en los compresores de la casa; el
   primer `set()` tras construir o `reset()` se aplica de golpe. */
const SOL_SUAVE = 0.01;

/* ---------------------------------------------------------------- CLASE A
   A la manera del Neve 1073 por su entrada de LÍNEA: 31267 → BA283 (clase A)
   → LO1166. Por la de micro el transformador (10468) ve nivel de micro y no
   satura nunca; por la de línea ve la fuente, y así es como se usa un 1073
   para dar color a algo ya grabado. */
/* El codo: 1 % de THD a +27,9 dBu. AMS publica «más de +26 dBu» (1073N) y SOS
   mide +29 en el BAE 1073; con el 1 % más abajo la THD a +20 dBu se pasaba del
   0,07 % que publica AMS. n = 4, el más blando de los tres. */
const SOL_A_S = 4.8, SOL_A_N = 4;
/* El sesgo de la clase A: un transistor solo corta por un lado antes que por
   el otro (recorte ±3 % asimétrico). De él salen, a +20 dBu, un 2.º casi
   igual al 3.º (−70,1 y −71,5 dB; «casi la misma cantidad de segundo y
   tercero», SOS sobre el 1073LB) y, con el previo empujado al 5 %, un 2.º a
   8,8 dB del 3.º; sin sesgo, a 16, menos par que el 312. */
const SOL_A_B = 0.03;
/* Lo que la realimentación deja de la etapa: el 2.º que manda con la señal
   baja (−99 dB a 0 VU, 1 kHz). */
const SOL_A_C2 = -1e-4, SOL_A_C3 = 0;
/* Transformador de salida LO1166: el corte de su inductancia a 4 Hz (con el
   de entrada y el acoplo, −3 dB a 7,2 Hz y −0,44 dB a 20 Hz: SOS mide −3 dB
   «hacia 8 Hz» en el 1073LB y AMS publica ±0,5 dB a 20 Hz). El flujo que
   aguanta sale del 0,07 % que publica AMS a 50 Hz y +20 dBu para todo el
   previo: 0,061 % medido. Con eso, a +24 dBu y 40 Hz, 0,64 % (1 kHz, 0,20). */
const SOL_A_SAL_HZ = 4, SOL_A_SAL_LIM = 0.165;
/* Transformador de entrada de línea 31267: ve la FUENTE, delante de la
   GANANCIA. A 0 VU es transparente; con una fuente de graves caliente sí se
   nota: la misma salida a 40 Hz con la fuente a +24 dBu y GANANCIA −6 sale
   con 0,15 % de THD, y con la fuente a +18 y GANANCIA 0, con 0,07. */
const SOL_A_ENT_HZ = 4, SOL_A_ENT_LIM = 0.3;
/* El condensador de acoplo entre etapas, con el dieléctrico de Channel9: a 0 VU
   y 40 Hz, un 2.º a −89 dB (tres veces la THD de 1 kHz); con una mezcla a
   0 VU, −65 dB de distorsión en total. Al doble de profundidad eran −59, y
   buena parte del presupuesto de 50 Hz y +20 dBu se lo comía él y no el
   hierro. */
const SOL_A_ACOPLO_HZ = 3, SOL_A_DIELEC = 0.01;
/* −3 dB a 40 kHz (AMS 1073N; SOS 1073LB): −0,31 dB a 20 kHz, medido. */
const SOL_A_LP_HZ = 40000, SOL_A_LP_Q = Math.SQRT1_2;

/* --------------------------------------------------------------- DISCRETO
   A la manera del API 312: 2516 → 2520 → 2503. El transformador de entrada no
   satura en su uso (micro, o línea tras el atenuador de −20 dB): de él sólo
   queda su caída de graves, repartida en los cortes de abajo. */
/* +31 dBu de salida máxima (API, 312): 1 % a +31,1 medido. n = 8: la
   realimentación del 2520 aguanta hasta cerca del raíl y suelta de golpe
   (3,1 dB del 0,3 al 3 %, contra 5,7 del 1073). */
const SOL_D_S = 4.87, SOL_D_N = 8;
/* Un pelo de asimetría: sin ella el recorte sería sólo impar, y SOS oye
   segundo y tercero. Empujado al 5 %, el 2.º queda a 14 dB del 3.º. */
const SOL_D_B = 0.005;
/* El resto de la etapa, impar por delante: a +20 dBu, 3.º a −81 y 2.º a −85
   dB («más tercero al subir», SOS sobre el 312). */
const SOL_D_C2 = 1e-4, SOL_D_C3 = 3e-4;
/* El CRUCE de la salida en clase AB: la ganancia baja un 0,2 % en una franja
   de ±0,005 (−41 dBFS) alrededor del cero, lo que queda tras la
   realimentación. Es el «punto de aspereza a nivel bajo» que SOS le oye al
   312: a −16 dBu, 0,019 % de THD, seis veces la de 0 VU. Corre a la
   frecuencia base (ver `SolEtapa.cruce`). */
const SOL_D_CRUCE = 2e-3, SOL_D_CRUCE_W = 0.005;
/* Transformador de salida 2503, empujado por el 2520 (fuente de baja
   impedancia): corte a 3,5 Hz, que con el acoplo da −1,0 dB a 8 Hz (SOS), y
   más flujo que el LO1166: a +24 dBu y 40 Hz, 0,034 % (el 1073, 0,64). */
const SOL_D_SAL_HZ = 3.5, SOL_D_SAL_LIM = 0.4;
/* Acoplo de entrada con el dieléctrico de Channel9, a menos de la mitad que
   en el 1073: en Channel9 también es el API el que lo lleva más bajo
   (`iirAmount` 0,004096 contra 0,005832 del Neve). */
const SOL_D_ACOPLO_HZ = 2, SOL_D_DIELEC = 0.007;
/* «Cae suave desde los 10 kHz: −1 dB a 20 kHz, −3 dB a 35 kHz» (SOS, 312).
   Dos polos iguales a 57 kHz: −1,05 dB a 20 kHz y −3 a 36,5 kHz, medidos.
   API publica ±0,5 dB hasta 40 kHz; ver NOTAS. */
const SOL_D_LP_HZ = 57000, SOL_D_LP_Q = 0.5;

/* ---------------------------------------------------------------- CONSOLA
   A la manera del canal SSL 4000 E por su entrada de LÍNEA, balanceada con
   operacionales: sin transformador en el camino. (La de micro del E sí lleva
   un Jensen, según el manual del XLogic E Signature, pero ve nivel de micro.) */
/* «Más de +26 dBu al empezar a recortar» (XLogic E Signature): 1 % a +27,1
   medido. n = 16: un operacional con toda su realimentación hasta el raíl;
   a 3 dB del recorte, 0,01 %. Con n = 8 el codo medía lo mismo que el del
   312 (2,9 dB) y a +24 dBu pasaba del 0,025 % que publica SSL. */
const SOL_C_S = 2.65, SOL_C_N = 16;
const SOL_C_B = 0;
/* Lo que deja un NE5534 realimentado: 0,0025 % a +20 dBu, 0,009 % a +24
   (SSL publica menos de 0,025 % ahí, ruido incluido). */
const SOL_C_C2 = 3e-5, SOL_C_C3 = 6e-5;
/* Acoplo de la línea: 2 Hz. ±0,20 dB de 20 Hz a 20 kHz, medido (SSL: ±0,25).
   Sin el dieléctrico que Channel9 sí le pone a su SSL: el encargo pide el más
   limpio de los tres, y con él los graves de la CONSOLA dejarían de salir
   igual que los agudos (a +24 dBu, 40 Hz y 1 kHz con la misma THD). */
const SOL_C_ACOPLO_HZ = 2;
/* El ultrasónico de Channel9 (su voz SSL) con sus Q áureas, a 80 kHz: +0,22 dB
   a 20 kHz, medido, y la loma (+1,7 dB) a 64 kHz, fuera de lo audible. */
const SOL_C_LP_HZ = 80000, SOL_C_LP_Q1 = 1.618033988749895, SOL_C_LP_Q2 = 0.618033988749895;

