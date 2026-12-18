/* ============================ LPG 292 ============================ */
/* ============================================================================
   LPG 292 · el circuito del lowpass gate de Buchla, para HarmOSC y Modulor
   Lo pidió Lord Labsubs el 27-sep-2026, después de comparar el lowpass gate de
   la casa con lo que hay publicado. El vactrol de aquí se queda —sube deprisa,
   baja despacio, se estira al cerrarse y tiene MEMORIA, que el modelo
   publicado no tiene—, y lo que cambia, si se elige el modelo 292, es lo que
   hay DETRÁS del vactrol: en vez de un paso bajo genérico y un VCA aparte, el
   circuito del Buchla 292, donde una sola resistencia —la de la LDR— mueve a
   la vez el corte y la ganancia, como en el aparato.

   ESCRITO DESDE EL ARTÍCULO, NO DESDE CÓDIGO. Julian Parker y Stefano
   D'Angelo, «A Digital Model of the Buchla Lowpass-Gate», DAFx-13. La versión
   publicada en código (mkplugins, para SuperCollider) es GPL-3 y dice que el
   copyright es de los autores: no se ha abierto. Lo de aquí sale de las
   ecuaciones del artículo, planteadas otra vez a partir del circuito:

     nudo x:  C2·dVx/dt = (Vin − Vx)/Rf + (Vout − Vx)/Rf + C3·d(a·f(Vout) − Vx)/dt
     salida:  C1·dVout/dt = (Vx − Vout)/Rf − Vout/Rα

   con C1 = 1 nF, C2 = 220 pF y, según el modo, C3 y Rα de la tabla 1:
   AMBOS 0 y 5 MΩ, VCA 0 y 5 kΩ, FILTRO 4,7 nF y 5 MΩ. En continua da la
   ganancia del artículo, Rα / (Rα + 2·Rf): comprobado. La realimentación de
   resonancia solo existe en FILTRO —en los otros dos C3 es cero—, lleva el
   diodo del artículo, f = tanh, linealizado alrededor de la muestra anterior
   para no tener que iterar, y se queda al 80 % del máximo estable de su
   ecuación 23 (medido: +4 dB de pico; al 90 % ya son +9 y suena a filtro de
   sintetizador, no a 292).
   Se integra con la regla trapezoidal sobre los dos estados de verdad —las
   dos tensiones de condensador—, que es lo que el artículo llama preservar
   la topología y lo que lo deja estable aunque Rf salte de 1,5 kΩ a 35 MΩ de
   una muestra a otra: medido, con ruido y el modo más resonante, el pico no
   pasa de 2. Sin sobremuestreo: el artículo lo usa para que el corte no se
   curve cerca de Nyquist, y aquí eso solo pasa con el Brillo por encima de
   unos 12 kHz, donde un paso bajo ya no se oye cerrar.

   DEL VACTROL A LA RESISTENCIA. La LDR del artículo: Rf = A / If^1,4 + B,
   con A = 3,464 y B = 1136,212, ajustado al VTL5C3/2, y la corriente del LED
   entre 10 µA y 40 mA. La conductancia del vactrol de la casa, y (de 0 a 1),
   se lee como corriente con If = 40 mA · y²: con la corriente proporcional a
   y a secas —lo físico— la nota tardaba más del doble de lo que dice CAÍDA
   en bajar 20 dB; con y², en HarmOSC con Caída a 0,6 s, tarda 0,82 s
   (`probar_lpg292`): algo más que el mando, porque el circuito sostiene el
   golpe antes de cerrar, y eso es justo lo que lo distingue.
   LO QUE CAMBIA, MEDIDO. A la misma pérdida de nivel, el brillo es el mismo
   en los dos modelos —la ley de la casa ya seguía bien el acoplamiento del
   circuito—. Lo que cambia es el tiempo: el 292 golpea más abierto y sostiene
   el golpe —a los 100 ms ha bajado 0,3 dB y el VACTROL 4—, y luego el corte
   baja por los armónicos. Y en FILTRO, la resonancia.
   BRILLO escala la resistencia entera, que es como cambiar los
   condensadores: con el vactrol abierto del todo, el corte queda en el Brillo
   (Rf·fc medido: 7,5·10⁷ en AMBOS y 1,05·10⁸ en FILTRO, con su resonancia:
   sin ella serían 2,6·10⁷, pero el pico sube el −3 dB). En VCA no hay filtro
   que colocar y no escala; su ganancia abierta, 5 kΩ / (5 kΩ + 2·Rf), se
   devuelve a 1 para que cambiar de modo no cambie el nivel.
   ========================================================================== */
const L292_A = 3.464, L292_B = 1136.212;
const L292_IMAX = 0.04, L292_IMIN = 1e-5;
const L292_C1 = 1e-9, L292_C2 = 220e-12, L292_C3 = 4.7e-9;
const L292_RA = [5e6, 5e3, 5e6];              // AMBOS, VCA, FILTRO
const L292_K = [7.5e7, 7.5e7, 1.05e8];         // Rf·fc medido; el de VCA no se usa
const L292_ABIERTA = L292_A / Math.pow(L292_IMAX, 1.4) + L292_B;
const L292_NVCA = (L292_RA[1] + 2 * L292_ABIERTA) / L292_RA[1];
const L292_RES = 0.8;                          // fracción del máximo estable, en FILTRO
/* Por debajo de esta conductancia el LED ya está en su corriente mínima y la
   salida lleva más de 90 dB abajo: la voz se puede dar por callada. */
const L292_Y0 = Math.sqrt(L292_IMIN / L292_IMAX) + 1e-3;

/* La resistencia de la LDR para una conductancia `y` del vactrol, el Brillo y
   el modo. Tiene un `pow`: se llama a velocidad de control, no por muestra. */
function l292Rf(y, bri, modo) {
  const u = y < 0 ? 0 : y > 1 ? 1 : y;
  const If = Math.max(L292_IMIN, L292_IMAX * u * u);
  const esc = modo === 1 ? 1 : (L292_K[modo] / Math.max(60, bri)) / L292_ABIERTA;
  return esc * (L292_A / Math.pow(If, 1.4) + L292_B);
}

/* Una muestra del circuito. `z` guarda tres números por puerta —Vx, Vout y
   la entrada anterior, que la regla trapezoidal necesita— a partir de `k`. */
function l292Paso(z, k, x, Rf, modo, sr) {
  const vx = z[k], vo = z[k + 1], x0 = z[k + 2];
  const Ra = L292_RA[modo], h = 0.5 / sr, g = 1 / Rf, ga = 1 / Ra;
  let m11 = L292_C2, m12 = 0, fo = 0;
  if (modo === 2) {
    const C3 = L292_C3, a = L292_RES * (2 * L292_C1 * Ra + (L292_C2 + C3) * (Ra + Rf)) / (C3 * Ra);
    const t = Math.tanh(vo);
    m11 += C3; m12 = -a * C3 * (1 - t * t);    // el diodo, linealizado en la muestra anterior
  }
  const a11 = -2 * g, a21 = g, a22 = -(g + ga);
  const l11 = m11 - h * a11, l12 = m12 - h * g, l21 = -h * a21, l22 = L292_C1 - h * a22;
  const r1 = (m11 + h * a11) * vx + (m12 + h * g) * vo + h * g * (x0 + x);
  const r2 = h * a21 * vx + (L292_C1 + h * a22) * vo;
  const det = l11 * l22 - l12 * l21;
  const nx = (r1 * l22 - l12 * r2) / det, no = (l11 * r2 - l21 * r1) / det;
  z[k] = nx; z[k + 1] = no; z[k + 2] = x;
  return modo === 1 ? no * L292_NVCA : no;
}


/* ============================================================================
   HARMOSC · oscilador armonico + Lowpass Gate + 3 LFOs y matriz
   Aditivo puro: la fundamental y siete armonicos, todos senoidales. Esa
   decision es la que hace barato al instrumento y no es una limitacion de la
   fase 1 por falta de ganas: una suma de senos en multiplos ENTEROS de la
   fundamental NO ALIASEA POR CONSTRUCCION. No hay nada que limitar en banda,
   no hacen falta tablas por octava ni PolyBLEP; basta con dejar de sumar el
   parcial que se pasa de Nyquist. Todo el trabajo que costaria un diente de
   sierra desaparece. Cuando entren sierra y cuadrada (fase 2) vuelve, porque
   entonces cada parcial trae su propia serie infinita.

   Dos consecuencias de haber elegido multiplos enteros:

   1. UNA SOLA FASE. El parcial n se lee en la tabla en n*fi, asi que hay un
      acumulador por voz y no ocho. Ocho lecturas de tabla contra ocho
      Math.sin: a ocho voces eso son tres millones de senos por segundo que no
      se calculan.
   2. HAY QUE REPARTIR LAS FASES DE ARRANQUE. Con las ocho a cero los parciales
      suman su maximo en el mismo instante: la onda se convierte en un impulso
      y suena a zumbido, no a instrumento. Las fases van repartidas en
      cuadratica (Schroeder). Medido: el factor de cresta baja de 3,07 a 1,89
      con el mismo espectro. El oido no oye la fase relativa de parciales
      estables; el limitador del master si.

   EL LOWPASS GATE es el motivo por el que esto suena a Buchla y no a organo, y
   NO es un filtro con envolvente. Un vactrol es una bombilla pegada a una LDR:
   sube deprisa, baja despacio, baja MAS despacio cuanto mas cerrada esta -la
   cola larga- y mas despacio todavia cuanto mas rato ha estado encendida: la
   LDR tiene memoria. El modelo son dos estados por voz:
     y  la conductancia, con constante de tiempo asimetrica;
     h  un integrador lento de y, que es esa memoria.
   La memoria tambien es asimetrica -se carga en decimas, se descarga en
   segundos-. Con un solo tiempo para las dos se descargaba durante la propia
   cola y para cuando importaba ya no quedaba: medido, la diferencia entre una
   nota corta y una larga se quedaba en un 8 %. Con los dos tiempos, la nota
   larga tarda 1,54 s en caer a la decima parte y la corta 0,96 s, con los
   mismos mandos. Con Memoria a cero las dos tardan lo mismo, 0,60 s.

   HO_K existe para que el mando de Caida diga la verdad. La integral del
   tiempo de bajada con el factor (1 + 2,2*(1-y)) hace que llegar al 10 % cueste
   5,39 constantes de tiempo, no 2,3; con HO_K = 1/5,39 el mando marca los
   segundos que de verdad tarda en caer al 10 %.

   TRES LFOs Y UNA MATRIZ DE CUATRO RANURAS, copiadas de Raids a proposito:
   mismas formas, misma sincronia al tempo, mismo orden de origenes -con el
   LFO 3 al final- y misma manera de leerse, para que quien sepa usar una sepa
   usar la otra. Los indices de origen y destino son DATOS DEL PROYECTO: los
   nuevos van al final y ninguno se reordena jamas.

   Lo que aqui es distinto de Raids: la mitad de los destinos -los ocho
   niveles, el barrido, el foco y el balance- no se aplican por muestra sino
   en el refresco de pesos, cada 32 muestras. Un nivel de armonico no necesita
   resolucion de muestra y calcularlo asi cuesta 32 veces menos; el tono si va
   por muestra, porque un vibrato a 6 Hz calculado cada 32 muestras se
   escalona. Y sin ninguna ranura puesta la maquina entera se salta con una
   comparacion: `hayRutas`.
   ========================================================================= */
const HO_T = 2048;
const HO_TAB = new Float32Array(HO_T + 1);
for (let i = 0; i <= HO_T; i++) HO_TAB[i] = Math.sin(i * 2 * Math.PI / HO_T);
/* fases de arranque repartidas en cuadratica: ver punto 2 del banner */
const HO_PH = new Float32Array(8);
for (let n = 1; n <= 8; n++) HO_PH[n - 1] = ((n * (n - 1) / 2) / 8) % 1;
const HO_K = 0.1855;
/* EL VACTROL DE LA CASA, un paso: el de HarmOSC y el de los LPG de Modulor,
   que son el MISMO para que CAÍDA y MEMORIA signifiquen lo mismo en los dos.
   `s` es cualquier objeto con `y` —la conductancia, 0..1— y `h` —la memoria—:
   la voz de HarmOSC o la ranura de Modulor. `c` es a dónde tira la bombilla.
     · sube con `tSub` segundos de constante de tiempo;
     · baja con `tBaj` segundos HASTA EL 10 % —de ahí HO_K, ver arriba—,
       estirado al cerrarse, (1 + 2,2·(1 − y)), y alargado por la memoria,
       (1 + 3·mem·h);
     · la memoria sigue a la conductancia, cargándose en 0,35 s y
       descargándose en 3.
   Euler con el paso recortado a 1: un tiempo más corto que `dt` no diverge,
   salta. Es de MUESTRA: HarmOSC lo llama en su bucle y Modulor, que lleva sus
   envolventes a velocidad de control, MDL_CTRL veces por bloque. Las
   operaciones van en el mismo orden que cuando vivía dentro de HarmOSC, y
   eso es lo que deja sus muestras idénticas bit a bit. */
function vactrolPaso(s, c, tSub, tBaj, mem, dt) {
  const tau = c > s.y ? tSub
    : tBaj * HO_K * (1 + 3 * mem * s.h) * (1 + 2.2 * (1 - s.y));
  const av = dt / tau; s.y += (c - s.y) * (av < 1 ? av : 1);
  const ah = dt / (s.y > s.h ? 0.35 : 3); s.h += (s.y - s.h) * (ah < 1 ? ah : 1);
  return s.y;
}
const HO_GAN = 0.32;      // medido: con los ocho parciales al maximo el pico se queda en 0,30
/* Divisiones del compas, en pulsos. Los ROTULOS estan en el hilo principal
   (HO_DIVN) porque solo sirven para escribir; aqui viven los valores. Las dos
   listas tienen que tener el mismo largo, en el mismo orden. */
const HO_DIV = [16, 8, 4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];
/* El indice se recorta al array a proposito. Los rotulos viven en el hilo
   principal (HO_DIVN) y nada obliga a que las dos listas tengan el mismo
   largo: si alguien anade una division alli y no aqui, `HO_DIV[i]` seria
   undefined, la frecuencia NaN y el LFO se pararia en silencio. Recortando,
   el fallo es una division equivocada -que se oye y se arregla- en vez de un
   LFO muerto que nadie relaciona con nada. Mismo problema que TEMA_TOKENS. */
function hoDiv(i) {
  const k = Math.round(i);
  return HO_DIV[k < 0 ? 0 : k >= HO_DIV.length ? HO_DIV.length - 1 : k];
}
/* Destinos de modulacion. Los indices son datos guardados en el proyecto, asi
   que los nuevos se anaden AL FINAL y ninguno se reordena jamas. */
const HO_D_TONO = 1, HO_D_BAR = 2, HO_D_FOCO = 3, HO_D_PI = 4;
const HO_D_H1 = 5;                                  // 5..12 = los ocho niveles
const HO_D_BRI = 13, HO_D_CAI = 14, HO_D_GOL = 15, HO_D_MEM = 16, HO_D_VOL = 17;
const HO_D_L1R = 18, HO_D_L2R = 19, HO_D_L3R = 20;  // frecuencia de cada LFO
const HO_D_MOR = 21;                                // el Morph de la forma de onda (6-oct-2026)

function hoSeno(x) {
  const ph = x - Math.floor(x), t = ph * HO_T, i = t | 0;
  return HO_TAB[i] + (HO_TAB[i + 1] - HO_TAB[i]) * (t - i);
}
function hoLfo(ph, forma) {
  const f = Math.round(forma);
  if (f === 0) return Math.sin(ph * 6.283185307179586);
  if (f === 1) return 1 - 4 * Math.abs(((ph + 0.75) % 1) - 0.5);
  if (f === 2) return 2 * ph - 1;
  if (f === 3) return ph < 0.5 ? 1 : -1;
  return 0;                                         // 4 = aleatorio retenido
}
/* MORPH: la forma de cada parcial, de `k` = 0 a 4 —seno, triángulo, diente,
   cuadrada, pulso—, fundiendo cada forma con la siguiente. Es el MORPH de
   Raids (`rdRender`, caso 1) con sus mismas primitivas con polyBLEP, y tres
   diferencias, las tres medidas:
   - EL TRIÁNGULO Y EL DIENTE, DADOS LA VUELTA. `rdTri` y `rdSaw` tienen la
     fundamental en CONTRAFASE con el seno y con la cuadrada, y al fundir dos
     formas en contrafase la fundamental se cancela a medio camino: medido,
     un hueco de 9 dB entre el triángulo y el diente cuando sólo se le daba la
     vuelta al diente. Con los dos del revés, las cinco formas tienen la
     fundamental en fase y todos los cruces son lisos. Suenan igual: es el
     mismo espectro.
   - LAS FORMAS VAN IGUALADAS EN RMS, al del seno (0,707): triángulo y diente
     ×1,225, cuadrada ×0,707, y el pulso por su ancho. Sin igualar, mover el
     mando del seno a la cuadrada subía 3 dB y al pulso estrecho bajaba; un
     mando de timbre que mueve el nivel no se puede automatizar.
   - EL ÚLTIMO TRAMO ESTRECHA EL PULSO, del 50 al 10 %, y le quita la
     continua (2·ancho − 1): Raids funde una cuadrada con un pulso fijo, y con
     ocho parciales la continua de ocho pulsos estrechos se sumaba.
   Lo que no es gratis: el seno no aliasea y las otras formas sí, un poco —
   cada parcial trae su propia serie y polyBLEP la limpia, no la borra—. */
const HO_RT = 1.2247448713915890;                   // √(3/2): RMS del seno / RMS del triángulo o el diente
function hoMorph(p, dt, k) {
  if (k < 1) { const a = hoSeno(p); return a + (-rdTri(p) * HO_RT - a) * k; }
  if (k < 2) { const a = -rdTri(p) * HO_RT; return a + (-rdSaw(p, dt) * HO_RT - a) * (k - 1); }
  if (k < 3) { const a = -rdSaw(p, dt) * HO_RT; return a + (rdSq(p, dt, 0.5) * 0.7071067811865476 - a) * (k - 2); }
  const pw = 0.5 - 0.4 * (k > 4 ? 1 : k - 3);
  return (rdSq(p, dt, pw) - (2 * pw - 1)) * 0.7071067811865476 / (2 * Math.sqrt(pw * (1 - pw)));
}
/* Los ocho pesos del espectro. Toma los NIVELES ya modulados, no el objeto de
   parametros: con la matriz puesta cada voz tiene los suyos, asi que la
   funcion no puede leerlos de `p`.

   Tres reglas metidas aqui:
   - FOCO A CERO NO HACE NADA. El barrido multiplica por (piso + (1-piso)*
     ventana) y con el foco a cero `piso` vale 1 EXACTO, asi que los pesos son
     los mandos tal cual y mover el barrido no cambia ni un bit. Es la regla de
     la casa: insertar algo y no tocar nada no cambia el sonido.
   - EL PISO BAJA AL CUBO Y LA VENTANA SE ESTRECHA EN EXPONENCIAL. Con las dos
     lineales -piso = 1-foco, sigma = 3,5-3*foco- el mando no hacia casi nada
     en su mitad: a foco 50 el parcial mas lejano bajaba 5 dB. Ahora baja 17,1,
     y a foco 100 el vecino se queda a 13,8 dB del pico, que es un foco y no un
     aislador.
   - NADA POR ENCIMA DE NYQUIST, y con desvanecido en vez de corte en seco: un
     parcial que cruza Nyquist a mitad de un glide desapareceria de golpe, y eso
     se oye como un clic. Se desvanece en el ultimo 8 % de la banda. */
function hoPesos(niv, bar, foco, pi, f0, sr, out) {
  const w = out || new Float32Array(8);
  const piso = (1 - foco) * (1 - foco) * (1 - foco);
  const sig = 3.5 * Math.pow(0.16, foco);
  const den = 2 * sig * sig;
  const nyq = sr * 0.5;
  const par = 1 - Math.max(0, pi);                  // pi > 0 tira hacia los impares
  const imp = 1 - Math.max(0, -pi);
  for (let n = 1; n <= 8; n++) {
    let g = niv[n - 1];
    if (foco > 1e-4) { const d = n - bar; g *= piso + (1 - piso) * Math.exp(-d * d / den); }
    /* La fundamental NO entra en el balance pares/impares: en el Verbos sale
       por su propio conector, aparte de los pares y de los impares. */
    if (n > 1) g *= (n & 1) ? imp : par;
    const f = n * f0;
    if (f >= nyq) { w[n - 1] = 0; continue; }
    const m = (nyq - f) / (nyq * 0.08);
    w[n - 1] = m < 1 ? g * m : g;
  }
  return w;
}
/* Los valores de fabrica viven aqui Y en INSTS.harmosc, igual que RD_DEF: son
   dos ambitos distintos. El motor empuja todos los parametros al construir el
   instrumento, asi que esta copia solo cubre el instante anterior. */
const HO_DEF = {
  h1: 100, h2: 50, h3: 33, h4: 25, h5: 20, h6: 17, h7: 14, h8: 12,
  bar: 1, foco: 0, pi: 0, mor: 0, oct: 0, fin: 0, gl: 0,
  lpgM: 0, lpgMod: 0, gol: 0.003, cai: 0.6, bri: 5000, mem: 60,
  disp: 0, mono: 0, vol: -12,
  l1s: 0, l1r: 2, l1sy: 0, l1dv: 4, l2s: 3, l2r: 0.4, l2sy: 0, l2dv: 2,
  l3s: 1, l3r: 0.12, l3sy: 0, l3dv: 1, bpm: 120,
  m1s: 0, m1d: 0, m1a: 0, m2s: 0, m2d: 0, m2a: 0,
  m3s: 1, m3d: 0, m3a: 0, m4s: 4, m4d: 0, m4a: 0, m5s: 0, m5d: 0, m5a: 0, m6s: 0, m6d: 0, m6a: 0, m7s: 0, m7d: 0, m7a: 0, m8s: 0, m8d: 0, m8a: 0,
  m1x: 3, m2x: 3, m3x: 3, m4x: 3, m5x: 3, m6x: 3, m7x: 3, m8x: 3   // ×1
};
class HoVoice {
  constructor() {
    this.on = false; this.id = null; this.age = 0; this.gate = 0;
    this.ph = 0; this.freq = 440; this.tgt = 440; this.note = 60; this.vel = 1; mpeVozCero(this);
    this.gN = 0; this.gStep = 1;
    this.y = 0; this.h = 0;              // vactrol: conductancia y memoria
    this.ga = 0;                         // puerta simple, solo para el modo FILTRO
    this.ic1 = 0; this.ic2 = 0; this.gf = 0;
    this.z = new Float64Array(3); this.rf = 1e7;   // el circuito del 292: Vx, Vout y la entrada anterior
    this.golpe = 0;                      // muestras que le quedan al disparo en modo PULSO
    this.cnt = 0;
    this.w = new Float32Array(8);        // pesos ya calculados
    this.niv = new Float32Array(8);      // niveles despues de la matriz
    this.mor = 0;                        // Morph de la voz, 0..1, despues de la matriz
    this.tSub = 0.003; this.tBaj = 0.6; this.mem = 0.6;
    this.cPk = 0; this.cN = 0; this.cW = 512;   // la cola: pico de la ventana, muestras y largo (ver HO_COLA)
  }
}
/* (6-dic-2026) LA COLA QUE YA NO SE OYE. Suelta la nota (y acabado el golpe
   en PULSO), una voz se apaga en cuanto lo que saca pasa una ventana entera
   —periodo y medio de su nota, 512 muestras como poco— por debajo de
   HO_COLA (−100 dBFS, con el Volumen; la matriz lo sube 6 dB como mucho). Antes
   seguía hasta que el vactrol bajaba a 3e-4: de 1 a 4 s más (con CAÍDA
   larga, más) entre −80 y −120 dBFS, gastando como una voz que suena. El
   filtro del LPG no tiene resonancia (Q 0,707) y, sin excitación, el vactrol
   sólo baja: lo que sale ya no vuelve a subir. Pedido por Lord Labsubs. */
const HO_COLA = 1e-5;
class HarmOscProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.killN = Math.max(1, Math.round(sampleRate * 0.004)); this.kill = 0;
    this.p = Object.assign({}, HO_DEF);
    this.v = []; for (let i = 0; i < 8; i++) this.v.push(new HoVoice());
    this.q = []; this.n = 0; this.held = [];
    this.ultFreq = 0;
    this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.sh1 = 0; this.sh2 = 0; this.sh3 = 0;
    /* Los ocho niveles, en un array plano y en 0..1. Leerlos como p['h'+n] son
       ocho concatenaciones de cadena por voz y por refresco: con ocho voces,
       casi cien mil por segundo para ocho numeros que solo cambian cuando
       llega un mensaje. Es la misma leccion que dejo escrita la matriz de
       Raids. */
    this.hArr = new Float32Array(8);
    this.rutas = []; this.hayRutas = false;
    this.actualizarNiveles(); this.compilarMatriz();
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') {
        if (m.k === 'lfoReset') { this.lp1 = 0; this.lp2 = 0; this.lp3 = 0; this.c1 = 0; this.c2 = 0; this.c3 = 0; return; }
        /* Mismo motivo que en Raids: cambiar de modo con notas sonando dejaba
           voces colgadas, porque los note-off de mono salen por otra rama. */
        if (m.k === 'mono' && (m.v > 0.5) !== (this.p.mono > 0.5)) {
          this.v.forEach(x => { x.gate = 0; });
          this.held.length = 0;
        }
        this.p[m.k] = m.v;
        // h1..h8 -> el array plano; m1d, m2s... -> recompilar la matriz
        if (m.k.length === 2 && m.k.charCodeAt(0) === 104) this.hArr[+m.k[1] - 1] = m.v / 100;
        else if (m.k.length === 3 && m.k.charCodeAt(0) === 109
                 /* El tope sale de RV_RANURAS y no de un 52 escrito a mano: con el
                    número a mano, subir las ranuras dejaba las nuevas mudas —los
                    parámetros llegaban y nadie recompilaba—. Medido: la misma ruta
                    en la ranura 5 sonaba como no poner ninguna. */
                 && m.k.charCodeAt(1) >= 49 && m.k.charCodeAt(1) <= 48 + RV_RANURAS) this.compilarMatriz();
      }
      else if (m.t === 'on' || m.t === 'off' || m.t === 'x') this.q.push(m);
      else if (m.t === 'panic') { this.kill = this.killN; this.q.length = 0; this.held.length = 0; }
    };
  }
  actualizarNiveles() { for (let n = 1; n <= 8; n++) this.hArr[n - 1] = this.p['h' + n] / 100; }
  /* Compila las cuatro ranuras a rutas[destino] = [origen, cantidad, ...].
     Las rutas con cantidad 0 o sin destino se descartan: aportan 0 por
     definicion, y descartarlas es lo que deja `hayRutas` en false y permite
     saltarse la matriz entera con una comparacion. */
  compilarMatriz() {
    const p = this.p, r = [];
    let hay = false;
    mtxMultEmpezar(this);
    for (let k = 1; k <= RV_RANURAS; k++) {
      const amt = p['m' + k + 'a'];
      if (!amt) continue;
      const dst = Math.round(p['m' + k + 'd']);
      if (!dst) continue;
      (r[dst] || (r[dst] = [])).push(mtxMultRuta(this, p, k, Math.round(p['m' + k + 's']), MTX_LFOS_RAIDS), amt);
      hay = true;
    }
    this.rutas = r; this.hayRutas = hay;
  }
  /* `modAt` es un envoltorio pequeño, que V8 inserta en línea, y el cuerpo va en
     `modAtE`: los tres LFO entran y el valor sale por `this.mdA` en vez de cruzar
     la llamada como números sueltos, que V8 guardaba en el montón, varias veces
     por voz y por muestra (30-nov-2026). */
  modAt(dst, l1, l2, v, l3) {
    if (!this.hayRutas) return 0;
    const a = this.mdA || (this.mdA = new Float64Array(4));
    a[1] = l1; a[2] = l2; a[3] = l3; this.modAtE(dst, v); return a[0];
  }
  modAtE(dst, v) {
    const l1 = this.mdA[1], l2 = this.mdA[2], l3 = this.mdA[3];
    if (!this.hayRutas) { this.mdA[0] = 0; return; }
    const rs = this.rutas[dst];
    if (rs === undefined) { this.mdA[0] = 0; return; }
    let acc = 0;
    for (let i = 0; i < rs.length; i += 2) {
      const src = rs[i];
      /* El LFO 3 va en el indice 6 -al final- por el mismo motivo que en
         Raids: los indices son datos del proyecto y no se reordenan nunca.
         Las dos envolventes de aqui -vactrol y memoria- son unipolares, como
         las de Raids; velocidad y nota, bipolares. */
      const val = src >= 100 ? this.lvs[src - 100] : src === 0 ? l1 : src === 1 ? l2 : src === 2 ? v.y
        : src === 3 ? v.h : src === 4 ? v.vel * 2 - 1
        : src === 5 ? (v.note - 60) / 24 : src === 6 ? l3 : +mpeFuente(this, v, src - 7);   // (8-dic) `+`: sin él, todo `val` iba al montón
      acc += val * rs[i + 1];
    }
    { this.mdA[0] = acc; return; }
  }
  alloc(id) {
    let v = this.v.find(x => !x.on);
    if (!v) v = this.v.reduce((a, b) => a.age < b.age ? a : b);
    v.on = true; v.id = id; v.age = ++this.n;
    return v;
  }
  /* Mismo portamento que Raids: rampa de razon constante -lineal en semitonos-
     y el ultimo paso pone el valor exacto. Interpolar en hercios corre distinto
     en graves que en agudos. */
  arrancarGlide(v, f, gl) {
    v.tgt = f;
    if (!(gl > 1e-4) || !(v.freq > 0) || Math.abs(v.freq - f) < 1e-9) { v.freq = f; v.gN = 0; return; }
    const N = Math.max(1, Math.round(gl * sampleRate));
    v.gN = N; v.gStep = Math.pow(f / v.freq, 1 / N);
  }
  process(_, outputs) {
    const out = outputs[0], n = out[0].length, p = this.p, f0 = currentFrame;
    const dt = 1 / sampleRate;
    for (let c = 0; c < out.length; c++) out[c].fill(0);
    let kill = this.kill;

    /* NADA SE ALOJA EN `process()` SI NO HAY NADA QUE REPARTIR. Estos dos
       `filter` fabricaban dos arrays por bloque y por instancia también con la
       cola vacía, que es como está la inmensa mayoría de los bloques. No se
       mide más rápido —cronometrado, las dos nubes se solapan—: es la regla de
       la casa de no alojar en el hilo de audio, donde no hay dónde recoger la
       basura sin que se oiga. */
    let pend = SIN_EVENTOS;
    /* (18-dic-2026) Y tampoco con la cola llena de notas que aún no tocan (las
       de un clip llegan por delante): sólo si alguna cae en este bloque. */
    let hayYa = false;
    for (let k = 0; k < this.q.length; k++) if (this.q[k].f < f0 + n) { hayYa = true; break; }
    if (hayYa) {
      pend = this.q.filter(e => e.f < f0 + n);
      this.q = this.q.filter(e => e.f >= f0 + n);
      pend.sort((a, b) => a.f - b.f);
    }
    let qi = 0;

    const gOut = Math.pow(10, p.vol / 20) * HO_GAN;
    const umCola = gOut > 0 ? HO_COLA / gOut : Infinity;   // HO_COLA, en lo que suma cada voz
    const rat = Math.pow(2, p.oct + p.fin / 1200);
    const modo = Math.round(p.lpgM);           // 0 ambos, 1 solo VCA, 2 solo filtro
    const m292 = p.lpgMod > 0.5;               // el circuito del Buchla 292 detrás del vactrol (banner LPG 292)
    const pulso = p.disp > 0.5;
    const mem0 = p.mem / 100;
    const tSub0 = Math.max(3e-4, p.gol), tBaj0 = Math.max(0.01, p.cai);
    const glide = p.gl > 1e-4 ? p.gl : 0;
    const nGolpe = Math.max(1, Math.round(tSub0 * 4 * sampleRate));
    const gaSub = dt / 0.005, gaBaj = dt / 0.06;
    const kk = 1 / 0.707;                      // el LPG no tiene resonancia ajustable
    const hay = this.hayRutas;
    const bar0 = p.bar, foco0 = p.foco / 100, pi0 = p.pi / 100;
    const mor0 = clampu((+p.mor || 0) / 100);

    for (let i = 0; i < n; i++) {
      while (qi < pend.length && pend[qi].f <= f0 + i) {
        const e = pend[qi++];
        const mono = p.mono > 0.5;
        if (e.t === 'x') mpeVozX(this.v, e);
        else if (e.t === 'on') {
          const v = mono ? this.v[0] : this.alloc(e.id);
          const fNota = 440 * Math.pow(2, (e.p - 69) / 12);
          const sonando = v.on && (modo === 2 ? v.ga : v.y) > 1e-4;
          if (mono) this.held.push({ id: e.id, p: e.p });
          v.on = true; v.id = e.id; v.age = ++this.n;
          /* Robar una voz que suena SIN reiniciar su fase ni el filtro: si no,
             chasquea. Es la misma leccion que costo un commit en Raids. */
          if (!sonando) { v.ph = 0; v.ic1 = 0; v.ic2 = 0; v.y = 0; v.h = 0; v.ga = 0; v.z.fill(0); }
          if (glide) v.freq = this.ultFreq || fNota; else if (!sonando) v.freq = fNota;
          this.arrancarGlide(v, fNota, glide);
          v.note = e.p; v.vel = 0.2 + e.v / 127 * 0.8; mpeVozCero(v);
          v.gate = 1; v.golpe = nGolpe; v.cnt = 0;
          this.ultFreq = fNota;
        } else {
          if (mono) {
            const k2 = this.held.findIndex(x => x.id === e.id);
            if (k2 >= 0) this.held.splice(k2, 1);
            const v = this.v[0];
            if (this.held.length) {
              const u = this.held[this.held.length - 1];
              v.id = u.id; v.note = u.p;
              this.arrancarGlide(v, 440 * Math.pow(2, (u.p - 69) / 12), glide);
            } else v.gate = 0;
          } else {
            const v = this.v.find(x => x.on && x.id === e.id);
            if (v) v.gate = 0;
          }
        }
      }

      /* --- los tres LFOs, uno para todo el instrumento, como en Raids --- */
      let r1 = +p.l1sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l1dv) : +p.l1r;
      let r2 = +p.l2sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l2dv) : +p.l2r;
      let r3 = +p.l3sy > 0.5 ? (p.bpm / 60) / hoDiv(p.l3dv) : +p.l3r;
      if (hay) {
        /* Un LFO puede modular la frecuencia de otro, o la suya. Es un FACTOR
           y no una suma -mas o menos 1 multiplica o divide por cuatro-, que es
           lo que hace util el mando en todo su recorrido. Los origenes por voz
           se leen de la primera voz viva, porque la frecuencia del LFO es una
           sola para todo el instrumento. */
        const vr = this.v.find(x => x.on) || this.v[0];
        if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
        const a1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
        const a2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
        const a3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);
        const q1 = this.modAt(HO_D_L1R, a1, a2, vr, a3);
        const q2 = this.modAt(HO_D_L2R, a1, a2, vr, a3);
        const q3 = this.modAt(HO_D_L3R, a1, a2, vr, a3);
        if (q1) r1 *= Math.pow(4, q1);
        if (q2) r2 *= Math.pow(4, q2);
        if (q3) r3 *= Math.pow(4, q3);
      }
      this.lp1 += r1 * dt; if (this.lp1 >= 1) { this.lp1 -= 1; this.c1++; this.sh1 = Math.random() * 2 - 1; }
      this.lp2 += r2 * dt; if (this.lp2 >= 1) { this.lp2 -= 1; this.c2++; this.sh2 = Math.random() * 2 - 1; }
      this.lp3 += r3 * dt; if (this.lp3 >= 1) { this.lp3 -= 1; this.c3++; this.sh3 = Math.random() * 2 - 1; }
      if (this.mult.length) { const F = MTX_FASES; F[0] = this.lp1; F[1] = this.lp2; F[2] = this.lp3; F[3] = this.c1; F[4] = this.c2; F[5] = this.c3; mtxMultValoresF(this.mult, this.lvs, p); }
      const l1 = Math.round(p.l1s) === 4 ? this.sh1 : hoLfo(this.lp1, p.l1s);
      const l2 = Math.round(p.l2s) === 4 ? this.sh2 : hoLfo(this.lp2, p.l2s);
      const l3 = Math.round(p.l3s) === 4 ? this.sh3 : hoLfo(this.lp3, p.l3s);

      let L = 0, ref = null;
      for (let k = 0; k < this.v.length; k++) {
        const v = this.v[k];
        if (!v.on) continue;
        if (!ref) ref = v;
        if (v.gN > 0) { v.freq *= v.gStep; if (--v.gN === 0) v.freq = v.tgt; }
        else v.freq = v.tgt;
        mpeVozPaso(v);

        /* Excitacion del vactrol. En PUERTA la nota lo mantiene encendido
           mientras esta pulsada; en PULSO recibe un golpe corto y a partir de
           ahi cae sola, que es como se toca un Buchla: la duracion de la nota
           deja de importar. */
        let c;
        if (pulso) { c = v.golpe > 0 ? v.vel : 0; if (v.golpe > 0) v.golpe--; }
        else c = v.gate ? v.vel : 0;

        vactrolPaso(v, c, v.tSub, v.tBaj, v.mem, dt);

        /* El modo FILTRO es el unico que necesita una puerta aparte. En un 292
           de verdad, con el VCA fuera, la senal pasa a nivel completo y solo la
           filtra el vactrol: con un teclado eso es un zumbido que no se apaga
           nunca. Se le pone una AR corta de 5/60 ms, que es la desviacion
           minima para que la nota termine. */
        const gt = v.gate ? 1 : 0;
        v.ga += (gt - v.ga) * (gt > v.ga ? gaSub : gaBaj);
        if (v.ga > 1) v.ga = 1;
        /* Con el 292 el volumen lo cierra el propio circuito, y lo de aquí
           sólo dice cuándo la voz ha dejado de sonar: con el LED en su
           corriente mínima la salida va más de 90 dB abajo. */
        const amp = modo === 2 ? v.ga : m292 ? (v.y > L292_Y0 ? 1 : 0) : v.y;
        if (!v.gate && amp < 3e-4) { v.on = false; continue; }

        // el tono SI va por muestra: un vibrato calculado cada 32 se escalona
        const mt = hay ? this.modAt(HO_D_TONO, l1, l2, v, l3) : 0;
        const fr = (mt ? v.freq * rat * Math.pow(2, mt * 2) : v.freq * rat) * mpeTonoX(v, this.p);

        /* Refresco de pesos. Dependen de los mandos, de la matriz y de la
           frecuencia -por Nyquist-, y se rehacen cada 32 muestras: 1500 veces
           por segundo, de sobra para que un glide o un LFO no den saltos, y 32
           veces mas barato que por muestra. hoPesos escribe en v.w y no
           reserva memoria. Aqui se recogen tambien los tiempos del vactrol,
           que son constantes de tiempo y no necesitan mas resolucion. */
        if ((v.cnt & 31) === 0) {
          if (hay) {
            for (let m = 0; m < 8; m++) {
              const md = this.modAt(HO_D_H1 + m, l1, l2, v, l3);
              v.niv[m] = md ? clampu(this.hArr[m] + md) : this.hArr[m];
            }
            const mb = this.modAt(HO_D_BAR, l1, l2, v, l3);
            const mf = this.modAt(HO_D_FOCO, l1, l2, v, l3);
            const mi = this.modAt(HO_D_PI, l1, l2, v, l3);
            // +-1 en el barrido recorre las siete posiciones de punta a punta
            const bar = mb ? Math.min(8, Math.max(1, bar0 + mb * 7)) : bar0;
            const foco = mf ? clampu(foco0 + mf) : foco0;
            const pi = mi ? Math.min(1, Math.max(-1, pi0 + mi)) : pi0;
            hoPesos(v.niv, bar, foco, pi, fr, sampleRate, v.w);
            // el Morph, como el foco: sumado y recortado
            const mo = this.modAt(HO_D_MOR, l1, l2, v, l3);
            v.mor = mo ? clampu(mor0 + mo) : mor0;
            // los tiempos, como factor: sumar segundos a un ataque de 3 ms no significa nada
            const mc = this.modAt(HO_D_CAI, l1, l2, v, l3);
            const mg = this.modAt(HO_D_GOL, l1, l2, v, l3);
            const mm = this.modAt(HO_D_MEM, l1, l2, v, l3);
            v.tBaj = mc ? tBaj0 * Math.pow(4, mc) : tBaj0;
            v.tSub = mg ? tSub0 * Math.pow(4, mg) : tSub0;
            v.mem = mm ? clampu(mem0 + mm) : mem0;
          } else {
            for (let m = 0; m < 8; m++) v.niv[m] = this.hArr[m];
            hoPesos(v.niv, bar0, foco0, pi0, fr, sampleRate, v.w);
            v.mor = mor0;
            v.tBaj = tBaj0; v.tSub = tSub0; v.mem = mem0;
          }
        }

        v.ph += fr * dt; if (v.ph >= 1) v.ph -= 1;
        const w = v.w;
        let s = 0;
        /* Con el Morph a cero, el bucle de siempre: senos de tabla, bit a bit
           el HarmOSC de antes. Con Morph, cada parcial es una onda con su
           propia fase —la misma de antes, (m+1)·fase + su desfase— y su propio
           paso, (m+1)·f/sr, que es lo que necesita polyBLEP. `hoPesos` ya ha
           dejado a cero los que pasan de Nyquist, así que el paso nunca llega
           a 0,5. */
        const km = v.mor * 4;
        if (!(km > 0)) {
          for (let m = 0; m < 8; m++) {
            const g = w[m];
            if (g > 1e-5) s += g * hoSeno((m + 1) * v.ph + HO_PH[m]);
          }
        } else {
          const dtf = fr * dt;
          for (let m = 0; m < 8; m++) {
            const g = w[m];
            if (!(g > 1e-5)) continue;
            let x = (m + 1) * v.ph + HO_PH[m]; x -= Math.floor(x);
            s += g * hoMorph(x, (m + 1) * dtf, km);
          }
        }

        if (m292) {
          /* EL 292: una sola resistencia, la de la LDR, mueve el corte y la
             ganancia a la vez, en los tres modos —en VCA el circuito es el
             mismo con otra resistencia de carga—. La resistencia sale del
             vactrol con un `pow`, así que va al mismo ritmo que el corte del
             modelo VACTROL: cada 16 muestras. */
          if ((v.cnt & 15) === 0) {
            const mbr = hay ? this.modAt(HO_D_BRI, l1, l2, v, l3) : 0;
            v.rf = l292Rf(v.y, mbr ? p.bri * Math.pow(4, mbr) : +p.bri, modo);
          }
          s = l292Paso(v.z, 0, s, v.rf, modo, sampleRate);
        } else if (modo !== 1) {
          /* SVF topologico igual que el de Raids. El corte se mueve con el
             vactrol, o sea cada muestra; el par pow+tan es lo mas caro del
             bucle, asi que se recalcula cada 16 muestras -3000 veces por
             segundo- igual que hace Gristleler con sus coeficientes. */
          if ((v.cnt & 15) === 0) {
            const mbr = hay ? this.modAt(HO_D_BRI, l1, l2, v, l3) : 0;
            const bri = mbr ? p.bri * Math.pow(4, mbr) : +p.bri;
            const fc = 30 * Math.pow(Math.max(60, bri) / 30, v.y);
            v.gf = Math.tan(Math.PI * Math.min(0.47, Math.max(20, fc) / sampleRate));
          }
          const g2 = v.gf;
          const b1 = 1 / (1 + g2 * (g2 + kk)), b2 = g2 * b1, b3 = g2 * b2;
          const v3 = s - v.ic2, u1 = b1 * v.ic1 + b2 * v3, u2 = v.ic2 + b2 * v.ic1 + b3 * v3;
          v.ic1 = 2 * u1 - v.ic1; v.ic2 = 2 * u2 - v.ic2;
          s = u2;
        }
        v.cnt++;
        const cv = s * amp * v.vel;
        L += cv;
        if (v.gate || (pulso && v.golpe > 0)) v.cN = 0;
        else {
          if (v.cN === 0) { v.cPk = 0; v.cW = Math.max(512, Math.ceil(1.5 * sampleRate / (fr > 1 ? fr : 1))); }
          const a = cv < 0 ? -cv : cv; if (a > v.cPk) v.cPk = a;
          if (++v.cN >= v.cW) { if (v.cPk < umCola) v.on = false; v.cN = 0; }
        }
      }
      const mv = hay ? this.modAt(HO_D_VOL, l1, l2, ref || this.v[0], l3) : 0;
      let y = mv ? L * gOut * Math.min(2, Math.max(0, 1 + mv)) : L * gOut;
      if (kill > 0) {
        y *= kill / this.killN;
        if (--kill === 0) this.v.forEach(x => { x.on = false; x.gate = 0; x.y = 0; x.ga = 0; });
      }
      for (let c = 0; c < out.length; c++) out[c][i] = y;
    }
    this.kill = kill;
    return true;
  }
}
registerProcessor('harmosc-proc', HarmOscProcessor);

