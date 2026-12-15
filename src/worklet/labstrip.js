/* ============================================================================
   LABSTRIP · channel strip
   Cadena en el orden clásico de consola:
     Entrada/Preamp → Filtros → Shape (gate + transitorios) → EQ →
     Compresor (FET / Opto / Bus) → Drive → Salida
   Todo el procesado va aquí dentro para poder medir la reducción de ganancia
   de verdad y devolverla a la interfaz.
   ========================================================================== */
const D2L = d => Math.pow(10, d / 20);
const L2D = l => 20 * Math.log10(l > 1e-9 ? l : 1e-9);

/* ============================================================================
   LOS CUATRO MODELOS ANALÓGICOS DE FILTRO, SUELTOS DEL DISPOSITIVO
   Portados de @audio/filter (MIT, Dmitry Iv.), que los escribe siguiendo a
   Zavalishin, «The Art of VA Filter Design» (2012): integradores TRAPEZOIDALES
   con la realimentación resuelta SIN RETARDO —ZDF—, que es lo que hace que la
   resonancia siga al corte hasta arriba en vez de desafinarse cerca de Nyquist.
   Con correcciones nuestras, todas medidas y contadas en los créditos: el
   factor (1 − G) de la estimación del lazo; y, desde el 16-nov-2026, el MS-20
   reescrito como Korg 35 —la topología del aparato, también desde Zavalishin—
   y la saturación del 303 y del SEM, que les bajaba el nivel y la resonancia.

   LA DIFERENCIA ENTRE LOS CUATRO NO ES LA CURVA, ES DÓNDE SATURAN:
     · MOOG   — escalera de transistores, cuatro polos con UNA saturación a la
                entrada del lazo. Redondea y engorda. Sus otras respuestas salen
                de MEZCLAR LAS TOMAS de las cuatro etapas, que es lo que hacía el
                Oberheim Xpander: los coeficientes son el binomio, no un gusto.
     · 303    — escalera de DIODOS. Sus etapas no llevan separadores, así que
                cada una carga a la de al lado y las cuatro salen de un sistema
                TRIDIAGONAL; y satura CADA etapa, no sólo la entrada. De ahí el
                «squelch». Es un paso bajo y nada más, como el aparato.
     · MS-20  — el Korg 35: dos polos con la realimentación SUMANDO por un
                paso banda y la saturación DENTRO del lazo. Sube a pico sin
                perder graves y, arriba del todo, se dispara y chilla.
     · SEM    — variable de estado de dos polos, lineal en pequeña señal; lo
                que lo limita es un amortiguamiento que crece con el nivel. El
                más redondo, y el único que da las tres respuestas por
                construcción.

   `tipo` es el orden DE LA CASA —0 bajo, 1 banda, 2 alto— y cada dispositivo
   traduce el suyo: Raids las declara en otro orden y Filtr en otro más, pero
   los índices de sus fichas son datos de proyecto y no se reordenan.
   ========================================================================== */
const FIL_DIODO_C = 0.1;     // cuánto se cargan dos etapas vecinas de diodos
/* LAS TRES CONSTANTES DE CARÁCTER (16-nov-2026), medidas y no a ojo:
   · FIL_DIODO_NL — cuánto satura cada etapa del 303, POR UNIDAD DE TIEMPO (ver
     el 303, abajo). Con 1 el 303 salía 4 dB por debajo del MOOG con el Empuje
     a fondo; con 0,5, a 2,5, y con la misma curva en cada etapa.
   · FIL_DIODO_K — la resonancia del 303 a fondo. Con las etapas lineales en
     pequeña señal, 5 hace que silbe a partir del 94 % de la Resonancia, sea
     cual sea el corte (el MOOG, a partir del 92 %).
   · FIL_K35_K — la del MS-20. Su lazo se dispara con 2 exactos; con 2,15 lo
     hace a partir del 91 %, y con la curva `res^0,7` el pico crece al girar
     como el del MOOG: +4 dB al 50 %, +10 al 70 %, +22 al 85 %.
   · FIL_SEM_B — cuánto amortigua el SEM su propio paso banda cuando crece. Con
     0,7 una sierra a −6 dBFS con la Resonancia a fondo no pasa de +3 dBFS. */
const FIL_DIODO_NL = 0.5;
const FIL_DIODO_K = 5;
const FIL_K35_K = 2.15;
const FIL_SEM_B = 0.7;

/* Un juego de coeficientes vacío. Quien use los modelos guarda uno por VOZ o
   por canal —nunca uno compartido, que sería mezclar dos filtros— y lo pasa. */
const filCoefsNuevo = () => ({ g: -1, G: 0, H: 1, G2: 0, G4: 0,
  d1: 1, d2: 1, d3: 1, d4: 1, c1: 0, c2: 0, c3: 0, sens: 0 });

/* Todo lo que depende SÓLO del corte. Se rehace cuando el corte se mueve y no
   en cada muestra: con el corte quieto —que es casi siempre— la escalera de
   diodos se ahorra seis divisiones por muestra y por voz. Medido en Filtr, eso
   es un 10 % de lo que cuesta el 303 y un 35 % de lo que cuesta el limpio; no
   abarata el modelo, abarata sus coeficientes. */
function filCoefs(o, g, modelo) {
  const G = g / (1 + g);
  o.g = g; o.G = G; o.H = 1 - G; o.G2 = G * G; o.G4 = o.G2 * o.G2;
  if (modelo !== 2) return o;
  const a = G * FIL_DIODO_C;
  o.d1 = 1 + a; o.c1 = -a / o.d1;
  o.d2 = o.d1 + G * o.c1; o.c2 = -a / o.d2;
  o.d3 = o.d1 + G * o.c2; o.c3 = -a / o.d3;
  o.d4 = 1 + G * o.c3;
  o.sens = o.G2 * o.G2 / (o.d1 * o.d2 * o.d3 * o.d4);
  return o;
}

/* Una muestra por uno de los cuatro modelos. `ic` son los SEIS estados del
   filtro —el paso banda del MS-20 lleva dos secciones de tres—, `co` los
   coeficientes de arriba, `res` la resonancia de 0 a 1 y `c4` lo mira sólo la
   escalera de transistores: es por qué etapa sale. */
/* El envoltorio: pequeño, así que V8 lo inserta en línea donde se llama, y la
   muestra, la resonancia, el empuje y la salida pasan por FIL_ARG en vez de
   cruzar una llamada como números sueltos: filAnalogN es demasiado grande
   para insertarlo y cada número que cruza así se guarda en el montón, cuatro
   por muestra y por canal (29-nov-2026). */
/* (8-dic-2026) Y el tipo, el modelo y c4 también: un tipo o un modelo que no
   salen enteros (FourMS) cruzaban igual, dos al montón por muestra. */
const FIL_ARG = new Float64Array(7);
function filAnalog(ic, x, co, res, tipo, drive, modelo, c4) {
  FIL_ARG[0] = x; FIL_ARG[1] = res; FIL_ARG[2] = drive; FIL_ARG[4] = tipo; FIL_ARG[5] = modelo; FIL_ARG[6] = c4 ? 1 : 0;
  filAnalogN(ic, co);
  return FIL_ARG[3];
}
function filAnalogN(ic, co) {
  const x = FIL_ARG[0], res = FIL_ARG[1], drive = FIL_ARG[2], tipo = FIL_ARG[4], modelo = FIL_ARG[5], c4 = FIL_ARG[6] !== 0;
  const G = co.G, H = co.H, G2 = co.G2;

  if (modelo === 1) {                          // ---------------- MOOG
    /* El (1 − G) de delante NO es cosmético y la biblioteca de la que sale esto
       se lo deja: una etapa vale G·v + (1−G)·s, así que al encadenar cuatro el
       factor sale común. Sin él la realimentación efectiva CRECE con el corte
       —1−G es 1/(1+g)— y medido, con la resonancia al 70 %, el filtro pasa de
       −0,8 dB de pico a 500 Hz a +104 a 6 kHz. La escalera de diodos de la
       misma biblioteca sí lo lleva, que es lo que delata el descuido. */
    /* EL EMPUJE VA A LA ENTRADA, NO AL LAZO (11-oct-2026). Con
       `tanh((x − k·S)·drive)` la realimentación también se multiplicaba por el
       Empuje —hasta ×12—, y el lazo, que auto-oscila con k·drive = 4, lo hacía
       ya con la Resonancia a un 8 %: con Empuje y Q altos el filtro silbaba
       solo. Se empuja la ENTRADA y la curva satura la suma, como en el aparato:
       la resonancia vuelve a llegar a la auto-oscilación en 4 sea cual sea el
       Empuje, y con la resonancia a cero el resultado es el mismo de antes. */
    const S = H * (G2 * G * ic[0] + G2 * ic[1] + G * ic[2] + ic[3]);
    /* Y por eso el tope sube de 4 a 4,4: sin el Empuje dentro del lazo, el
       `tanh` amortigua lo justo para que en 4 exactos la escalera NO llegue a
       silbar —medido, un golpe se apaga a −48 dB en un segundo—. Con 4,4 silba
       a partir del 91 % de la Resonancia, sea cual sea el Empuje. */
    const k4 = res * 4.4;
    let u = (x * drive - k4 * S) / (1 + k4 * co.G4);
    u = Math.tanh(u);
    const y1 = G * u + H * ic[0]; ic[0] = 2 * y1 - ic[0];
    const y2 = G * y1 + H * ic[1]; ic[1] = 2 * y2 - ic[1];
    const y3 = G * y2 + H * ic[2]; ic[2] = 2 * y3 - ic[2];
    const y4 = G * y3 + H * ic[3]; ic[3] = 2 * y4 - ic[3];
    if (tipo === 0) { FIL_ARG[3] = c4 ? y4 : y2; return; }
    if (tipo === 1) { FIL_ARG[3] = c4 ? 4 * (y2 - 2 * y3 + y4) : 2 * (y1 - y2); return; }
    { FIL_ARG[3] = c4 ? u - 4 * y1 + 6 * y2 - 4 * y3 + y4 : u - 2 * y1 + y2; return; }
  }

  if (modelo === 2) {                          // ---------------- 303
    /* Se elimina hacia adelante y se sustituye hacia atrás (Thomas) dos veces
       por muestra: una con el estado viejo para estimar el lazo y otra con la
       entrada ya despejada. Los denominadores y la sensibilidad vienen hechos
       de `filCoefs`, que es lo que abarata esto cuando el corte no se mueve.
       LA SATURACIÓN DE CADA ETAPA SE CUENTA POR UNIDAD DE TIEMPO, no por
       muestra (16-nov-2026). Era `(1 − G)·tanh(estado)`: cada muestra le quitaba
       al estado lo que el `tanh` le recorta, y como el integrador sólo repone
       G·(entrada − salida) por muestra, el equilibrio caía MÁS cuanto más bajo
       el corte y más alta la frecuencia de trabajo. Medido con una sierra a
       −6 dBFS: el 303 sonaba 10 dB por debajo del MOOG con el Empuje a cero y
       16 con el de fábrica de Filtr, y a −0,1 un seno de 50 Hz ya perdía 3 dB.
       Ahora la parte que se recorta va multiplicada por G (`kn`): pesa lo mismo
       a cualquier corte y a cualquier frecuencia de muestreo, en pequeña señal
       el filtro es lineal y con la señal fuerte cada etapa sigue apretando. */
    const d1 = co.d1, d2 = co.d2, d3 = co.d3, d4 = co.d4;
    const k = res * FIL_DIODO_K;
    const om = 1 - G, kn = G * FIL_DIODO_NL;
    const s0 = ic[0], s1 = ic[1], s2 = ic[2], s3 = ic[3];
    const e0 = om * (s0 - kn * (s0 - Math.tanh(s0))), e1 = om * (s1 - kn * (s1 - Math.tanh(s1))),
      e2 = om * (s2 - kn * (s2 - Math.tanh(s2))), e3 = om * (s3 - kn * (s3 - Math.tanh(s3)));
    let p1 = e0 / d1, p2 = (e1 + G * p1) / d2,
      p3 = (e2 + G * p2) / d3, p4 = (e3 + G * p3) / d4;
    /* Lo mismo que en la escalera de transistores: el Empuje, a la entrada. */
    let u = (x * drive - k * p4) / (1 + k * co.sens);
    u = Math.tanh(u);
    p1 = (e0 + G * u) / d1; p2 = (e1 + G * p1) / d2;
    p3 = (e2 + G * p2) / d3; p4 = (e3 + G * p3) / d4;
    const y3 = p4, y2 = p3 - co.c3 * y3, y1 = p2 - co.c2 * y2, y0 = p1 - co.c1 * y1;
    ic[0] = 2 * y0 - ic[0]; ic[1] = 2 * y1 - ic[1];
    ic[2] = 2 * y2 - ic[2]; ic[3] = 2 * y3 - ic[3];
    { FIL_ARG[3] = y3; return; }
  }

  if (modelo === 3) {                          // ---------------- MS-20
    /* EL KORG 35 (16-nov-2026), la topología del filtro del MS-20, y no una
       escalera de dos polos con realimentación negativa, que es lo que había:
       con dos polos y la realimentación restando, el pico no pasa de Q 0,87
       —medido, +0,5 dB a la Resonancia máxima— y el «MS-20» no resonaba.
       En el aparato la realimentación SUMA y pasa por un paso banda: un polo
       fuera del lazo, y dentro un paso bajo y, en la vuelta, un paso alto
       —en el paso alto, al revés—. En el corte la vuelta sale en fase con
       ganancia K/2, así que con K = 2 se dispara, y la saturación DENTRO del
       lazo es lo que le da el chillido cuando lo hace.
       Resuelto sin retardo, como los otros: la vuelta se despeja con el
       estado viejo y el `tanh` se aplica a lo despejado, como en el 303.
       G·H no pasa de ¼, así que el denominador no baja de 0,46 con K = 2,15.
       Sale lo que entra en el lazo después del paso bajo (o del alto): con
       eso la ganancia en la banda que pasa es 1 a cualquier resonancia, y el
       MS-20 no pierde graves al subirla, que es lo contrario que una
       escalera.
       El PASO BANDA son las dos secciones EN SERIE, como se parchea allí; por
       eso lleva seis estados, tres por sección. */
    const K = Math.pow(res, 0.7) * FIL_K35_K, KGH = K * G * H, den = 1 / (1 - KGH);
    let xin = x * drive;
    if (tipo !== 2) {
      const y1 = G * xin + H * ic[0]; ic[0] = 2 * y1 - ic[0];          // el polo de fuera
      let u = (y1 + K * H * H * ic[1] - H * ic[2]) * den;
      u = Math.tanh(u);
      const l2 = G * u + H * ic[1]; ic[1] = 2 * l2 - ic[1];             // el paso bajo del lazo
      const l3 = G * K * l2 + H * ic[2]; ic[2] = 2 * l3 - ic[2];        // y el paso alto de la vuelta
      if (tipo === 0) { FIL_ARG[3] = l2; return; }
      xin = l2;                                // PASO BANDA: y sigue por el alto
    }
    const a = tipo === 2 ? 0 : 3;
    const h1 = H * (xin - ic[a]); ic[a] = 2 * (xin - h1) - ic[a];      // el polo de fuera
    let u = (h1 - KGH * ic[a + 1] + H * ic[a + 2]) * den;
    u = Math.tanh(u);
    const h2 = H * (u - ic[a + 1]); ic[a + 1] = 2 * (u - h2) - ic[a + 1];   // el paso alto del lazo
    const l3 = G * K * h2 + H * ic[a + 2]; ic[a + 2] = 2 * l3 - ic[a + 2];  // y el paso bajo de la vuelta
    { FIL_ARG[3] = h2; return; }
  }

  // ---------------- SEM
  /* Las tres respuestas salen a la vez de la misma pasada: el paso alto es la
     incógnita que se despeja y los otros dos son sus dos integradores.
     LOS ESTADOS YA NO SE SATURAN (16-nov-2026). Era `estado = tanh(…)` en cada
     muestra, y eso tenía dos efectos, los dos malos: el paso banda no podía
     pasar de 1 —el pico de la resonancia se quedaba en el nivel de la
     entrada, que es lo que se oía como «poca resonancia»—, y el estado perdía
     en cada muestra lo que recortaba el `tanh`, más cuanto más bajo el corte
     —medido, un seno a −6 dBFS salía 6 dB más bajo—. Ahora el filtro es
     lineal en pequeña señal y lo que limita la resonancia es el AMORTIGUAMIENTO,
     que crece con el cuadrado del paso banda (`FIL_SEM_B`): el pico sube con la
     Resonancia y, cuando la señal es fuerte, se aplana solo, sin recortar. Se
     resuelve dos veces —con el paso banda de la muestra anterior y con el que
     sale—: con una sola, cerca de un cuarto de la frecuencia de muestreo el
     amortiguamiento llegaba tarde y el pico se iba a 23.
     LA RESONANCIA SE REPARTE COMO EN LAS ESCALERAS. Con R = 1 − 0,995·res el
     mando no hacía casi nada hasta el 80 % —Q 2,5— y lo hacía todo en el
     último 15 %. Con R = 200^(−res^1,8), el pico sube +7 dB al 50 %, +18 al 70 %
     y +27 al 85 %, como el MOOG, y al 100 % es el mismo de antes: Q 100. */
  const g = co.g, gg = 1 + g * g;
  const R0 = Math.pow(200, -Math.pow(res, 1.8));
  const xi = Math.tanh(x * drive);
  let R = R0 + FIL_SEM_B * ic[2] * ic[2];
  let hp = (xi - (2 * R + g) * ic[0] - ic[1]) / (gg + 2 * R * g);
  let bp = g * hp + ic[0];
  R = R0 + FIL_SEM_B * bp * bp;
  hp = (xi - (2 * R + g) * ic[0] - ic[1]) / (gg + 2 * R * g);
  bp = g * hp + ic[0]; ic[0] = g * hp + bp;
  const lp = g * bp + ic[1]; ic[1] = g * bp + lp;
  ic[2] = bp;
  { FIL_ARG[3] = tipo === 1 ? bp : tipo === 2 ? hp : lp; return; }
}

/* ----------------------------------------------------------------------------
   EL CORTE QUE SE DESLIZA (16-nov-2026)
   Lord Labsubs: con un encoder el barrido del corte sonaba perfecto y con el
   ratón se notaban saltos. El mando del panel manda un mensaje por evento —uno
   por fotograma, unos 60 centésimas por píxel— y los instrumentos lo ponían de
   golpe: un escalón del corte por mensaje, que con resonancia se oye. Filtr lo
   arregló con `setTargetAtTime` porque su corte es un AudioParam; los
   instrumentos lo reciben por el puerto, así que el deslizamiento va aquí.
   Lo que llega por mensaje es el DESTINO, y al principio de cada bloque el
   valor se acerca a él con una constante de 15 ms: en OCTAVAS lo que va en
   hercios —el barrido se oye en octavas, y en hercios el primer milisegundo
   de subir desde abajo se llevaba media octava— y en recta lo demás. Hasta el
   primer bloque, de golpe: lo que se manda al montar, o antes de un render,
   no es un gesto y no tiene que barrer.
   Por bloque y no por muestra, porque los seis ya rehacen sus coeficientes
   cuando el valor cambia, por voz: un bloque son 2,7 ms y lo que se mueve en
   uno es una fracción de lo que movía un mensaje.
   Nada se aloja en `paso()`: las claves y los destinos están en arrays hechos
   en el constructor; `toma()` corre en el hilo de mensajes. */
const DESLIZA_TAU = 0.015;
/* Bloques de más de 128 —Bloque de proceso en el diálogo de Audio— en celdas
   de 128, como FourMS: el `Desliza` y lo que cada aparato decide una vez por
   bloque avanzan igual que con el bloque de siempre, y el sonido no depende
   del tamaño de bloque.
   (5-dic-2026, fase 6t del Mac) Y LOS MENORES TAMBIÉN, EN LA REJILLA DE 128.
   Con 128 o menos el bloque entero iba a `trozo`, y lo que `trozo` decide al
   empezar —el paso del `Desliza`; en Trashpler y Romplakt, saltarse el tramo
   sin voces, con sus LFO— caía con 64 en otro sitio que con 128 (lo que
   exporta). Ahora todo bloque se parte en la rejilla de 128 contada desde la
   trama 0, y cada trozo sabe si empieza una celda (`ini`) y cuánto queda de
   ella (`cn`): lo que se decide por celda se decide ahí, por la celda entera,
   y el resto de la celda lo sigue. Sin guardar nada que se mueva de bloque en
   bloque (no dormiría): la celda empieza donde la trama es múltiplo de 128.
   Uno que nace a mitad de celda, o despierta a mitad, sigue con lo que había
   decidido. Con 128, igual bit a bit que antes; con otro tamaño, lo mismo que
   con 128. */
function procCeldas(self, out) {
  const n = out[0].length, f0 = currentFrame, q0 = f0 % 128;
  if (q0 + n <= 128) return self.trozo(out, n, f0, q0 === 0, 128 - q0);   // el bloque cabe en una celda: directo
  let C = self._celda;
  if (!C || C.length !== out.length) { C = self._celda = []; for (let c = 0; c < out.length; c++) C.push(new Float32Array(128)); }
  for (let o = 0; o < n;) {
    const f = f0 + o, q = f % 128, m = Math.min(n - o, 128 - q);
    self.trozo(C, m, f, q === 0, 128 - q);
    for (let c = 0; c < out.length; c++) { const d = out[c], s = C[c]; for (let j = 0; j < m; j++) d[o + j] = s[j]; }
    o += m;
  }
  return true;
}
class Desliza {
  constructor(hz, lin) {
    this.k = hz.concat(lin);
    this.hz = this.k.map((x, i) => i < hz.length);
    this.obj = new Float64Array(this.k.length).fill(NaN);
    this.vivo = false;
  }
  /* Devuelve si la clave es suya: quien llama no la escribe entonces. */
  toma(p, k, v) {
    const i = this.k.indexOf(k);
    if (i < 0) return false;
    v = +v;
    if (!this.vivo || !(v === v) || !(+p[k] === +p[k])) { p[k] = v; this.obj[i] = NaN; }
    else this.obj[i] = v;
    return true;
  }
  /* Al principio de cada bloque. Devuelve si ha movido algo. */
  paso(p, n) {
    this.vivo = true;
    const o = this.obj, a = 1 - Math.exp(-n / (DESLIZA_TAU * sampleRate));
    let movido = false;
    for (let i = 0; i < o.length; i++) {
      const d = o[i];
      if (!(d === d)) continue;
      const k = this.k[i], v = +p[k];
      let nv = this.hz[i] && v > 0 && d > 0 ? v * Math.pow(d / v, a) : v + (d - v) * a;
      if (Math.abs(nv - d) <= Math.abs(d) * 1e-4 + 1e-9) { nv = d; o[i] = NaN; }
      p[k] = nv; movido = true;
    }
    return movido;
  }
}

/* ----------------------------------------------------------------------------
   LAS DOCE TABLAS DE TRANSFERENCIA · el waveshaper del Korg 01/W (1991)
   Las usan DOS dispositivos: el MOLDEADOR de Modulor —donde nacieron, por voz—
   y WS01/W, el efecto suelto. Por eso viven aquí arriba, con los cuatro modelos
   de filtro, y no dentro de Modulor: el segundo usuario es lo que obliga a
   subir el código a donde lo vean los dos.

   Aquello no era un saturador con un mando de forma: era una TABLA DE
   TRANSFERENCIA. El 01/W llevaba SESENTA «wave shaping tables», que eran ondas
   de un solo ciclo usadas como funcion sobre la muestra que salia del
   oscilador —el valor de la muestra entra por el eje X y lo que sale es lo que
   dice la tabla en ese punto—, con nombres como Sine, DoubleSine, 2 Cycle,
   10 Cycle, Resonant 1 y 2, Parabola, Comb, Integers, Inverter, Super Sqr,
   Soft Curve y Wurly, y con el NIVEL gobernado por una envolvente propia
   (Start Level, Decay Time, Sustain Level y sensibilidad a la velocidad). De
   ahi su sonido: armonicos impares a puñados, muy cerca del Casio VZ.

   Aqui van DOCE, con los nombres del 01/W porque de ahi sale la idea y las
   CURVAS propias, porque las de Korg no se han publicado nunca y en esta casa
   no se inventa un dato y se dice que es de otro. La envolvente no hace falta
   inventarla: Modulor ya tiene cuatro, y cualquiera apunta a «Efecto · Empuje».

   Se precalculan una vez —un `sin` por muestra y por voz es caro, y ademas una
   TABLA es lo que el aparato tenia de verdad—: leerla son dos sumas y una
   multiplicacion. 2048 puntos por tabla, que para la mas movida —diez ciclos—
   son doscientos puntos por ciclo. */
const WS_N = 12, WS_TAM = 2048;
const WS_TABLA = (() => {
  const N = WS_TAM, T = new Float32Array(WS_N * (N + 1)), PI = Math.PI;
  const sg = u => u < 0 ? -1 : 1;
  const f = [
    u => Math.sin(PI / 2 * u),                                    //  0 SENO · casi recta; empujada, pliega
    u => Math.sin(PI * u),                                        //  1 DOBLE SENO · dobla la frecuencia
    u => Math.sin(2 * PI * u),                                    //  2 CICLO 2
    u => Math.sin(10 * PI * u),                                   //  3 CICLO 10 · un peine de armonicos
    u => Math.sin(PI / 2 * u * (1 + 6 * u * u)),                  //  4 RESONANTE · chirrido hacia los bordes
    u => u * (2 - Math.abs(u)),                                   //  5 PARABOLA · expande lo pequeño
    u => 0.8 * Math.sin(PI / 2 * u) + 0.2 * Math.sin(PI / 2 * 9 * u),  //  6 PEINE
    /* 7 ENTEROS · siete escalones, con el CANTO redondeado. Un salto vertical
       de verdad no tiene ancho de banda: medido, la version a pelo dejaba
       −27,6 dB de energia fuera de la serie armonica contra los −43 de las
       otras once, y eso es alias, no timbre. La transicion en `tanh` mantiene
       el escalon —que es lo que hace que suene a esto— y se lleva el canto
       infinito; empalma exacta en la mitad de cada escalon, asi que la curva
       sigue siendo continua.
       LA PENDIENTE SE ELIGIO MIDIENDO las tres, que es lo que dice la casa:
       con 5 el alias se arregla pero se lleva el caracter por delante —el
       centroide cae de 2773 Hz a 722—, con 24 vuelve a asomar (−42,1) para
       ganar 170 Hz, y con 16 quedan 1408 Hz de centroide y −43,3 de alias, o
       sea el mismo que las otras once y de balde. */
    u => { const y = u * 3.5, i = Math.round(y);
      return (i + 0.5 * Math.tanh((y - i) * 16) / Math.tanh(8)) / 3.5; },
    u => Math.abs(u) <= 0.5 ? u : sg(u) * (1 - Math.abs(u)),      //  8 INVERSOR · sube y se vuelve
    u => Math.tanh(6 * u) / Math.tanh(6),                         //  9 SUPER CUADRADA
    u => u * (1.5 - 0.5 * u * u),                                 // 10 CURVA SUAVE · el cubico de siempre
    u => u > 0 ? Math.tanh(2.6 * u) / Math.tanh(2.6)              // 11 WURLY · asimetrica
      : 0.72 * Math.tanh(1.1 * u) / Math.tanh(1.1)
  ];
  for (let k = 0; k < WS_N; k++)
    for (let i = 0; i <= N; i++) T[k * (N + 1) + i] = f[k](i / N * 2 - 1);
  return T;
})();
/* Lee la tabla `k` en `u` (−1..1) con interpolacion lineal. Pasado ±1 se
   sujeta al extremo: fuera de su rango la curva ya no dice nada, y sujetar es
   lo honrado. Envolver seria plegar, que es OTRO de los cuatro efectos. */
function wsLee(k, u) {
  const N = WS_TAM, b = k * (N + 1);
  const x = (u + 1) * 0.5 * N;
  if (x <= 0) return WS_TABLA[b];
  if (x >= N) return WS_TABLA[b + N];
  const i = x | 0, fr = x - i, a = WS_TABLA[b + i];
  return a + (WS_TABLA[b + i + 1] - a) * fr;
}

/* ----------------------------------------------------------------------------
   SOBREMUESTREO DE LA CASA · `Sobre(8)` y `Sobre(4)`
   Para cualquier etapa NO LINEAL que genere armónicos por encima de Nyquist:
   se sube, se aplica la curva a cada una de las muestras altas y se baja.
   ×8 para una curva sin memoria —con `tanhR` es barato—; ×4 cuando lo que hay
   que correr arriba es un filtro entero (Filtr), que cuesta el factor entero.
   Tres etapas de MEDIA BANDA en cascada (×2 · ×2 · ×2) y no un FIR largo: en
   una media banda la mitad de los coeficientes son cero, y sólo la primera
   etapa tiene que ser empinada —la de arriba puede dejar pasar mucho, porque
   lo quita la siguiente—. 67, 15 y 11 coeficientes (Kaiser β 9, 7 y 6), y
   con los ceros y la simetría aprovechados (`SobreMB`), 74 multiplicaciones
   por muestra a ×8 contra las 384 de un FIR de 192 que daba el mismo
   aliasing. Plano hasta 20 kHz (−0,05 dB).
   LATENCIA: `SOBRE8_LAT` / `SOBRE4_LAT`, exactas. Quien lo use tiene que retrasar
   también lo que NO pase por él —una mezcla seca, un drive a cero— y declarar
   esa latencia en su ficha (ver PDC).
   El par de Warps (`WpUp`/`WpDown`, ×6) NO es éste y no se cambia: es el del
   original y forma parte del sonido de Marps y de Raids.
   -------------------------------------------------------------------------- */
function sobreMedioBanda(N, beta) {
  const I0 = x => { let s = 1, t = 1; for (let k = 1; k < 50; k++) { t *= (x / 2 / k) * (x / 2 / k); s += t; } return s; };
  const h = new Float64Array(N), m = (N - 1) / 2;
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const t = i - m, r = 2 * i / (N - 1) - 1;
    const s = t === 0 ? 0.5 : (t % 2 === 0 ? 0 : Math.sin(Math.PI * t / 2) / (Math.PI * t));
    h[i] = s * I0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / I0(beta); sum += h[i];
  }
  for (let i = 0; i < N; i++) h[i] /= sum;
  return h;
}
const SOBRE_ETAPAS = [[67, 9], [15, 7], [11, 6]].map(([N, b]) => sobreMedioBanda(N, b));
/* UNA ETAPA ×2 DE MEDIA BANDA, subida y bajada, aprovechando lo que tiene una
   media banda: en la subida, una de las dos fases es sólo el coeficiente
   central —un RETARDO, sin cuenta— y la otra es simétrica, así que se suman
   las muestras a pares antes de multiplicar; en la bajada, lo mismo. Con eso
   la etapa de 67 coeficientes hace 17 multiplicaciones por muestra en vez de
   34. Cronometrado en node, un segundo estéreo con sólo los filtros: 80 ms la
   primera versión —índices dispersos y un bucle por coeficiente—, 40 ésta, y
   las dos dan lo mismo hasta la precisión del Float32 (1e-7).
   `pad`: la etapa de ARRIBA de bajada lee una muestra más atrás. Es el
   retardo de 1/8 (a ×8) o 1/4 (a ×4) que le falta a la cascada —36,875 y
   35,75— para ser una latencia entera: una con decimales no la compensa nadie
   sin interpolar. */
class SobreMB {
  constructor(h, pad) {
    const N = h.length, m = (N - 1) >> 1;             // m es impar
    this.K = (m - 1) >> 1;                            // retardo de la fase central
    this.m = m;
    const d = [];
    for (let j = 0; j < N; j += 2) d.push(h[j]);      // la fase densa: 2K+2 coeficientes
    this.L = d.length;
    const H = this.L >> 1;
    this.cS = new Float64Array(H); this.cB = new Float64Array(H);
    for (let k = 0; k < H; k++) { this.cS[k] = 2 * d[k]; this.cB[k] = d[k]; }
    /* El central NO es exactamente 0,5: normalizar la ganancia lo mueve en la
       quinta cifra, y usar 0,5 a secas daba 3e-5 de ganancia de más. */
    this.hc = h[m]; this.hc2 = 2 * h[m];
    this.zs = new Float64Array(this.L * 2); this.is = 0;
    this.nb = N + 1; this.zb = new Float64Array(this.nb * 2); this.ib = 0;
    this.pad = pad ? 1 : 0;
  }
  limpiar() { this.zs.fill(0); this.zb.fill(0); }
  /* Entra una muestra, src[j], y salen dos, en out[o] y out[o+1]. La muestra
     se lee de su array y no llega como argumento, y lo de `baja` se escribe
     en dst[j] en vez de devolverse: cada número que cruza una llamada que V8
     no inserta en línea se guarda en el montón, y esto va cuatro u ocho veces
     por muestra (29-nov-2026). */
  sube(src, j, out, o) {
    const x = src[j];
    const L = this.L, z = this.zs;
    const i = this.is = this.is === 0 ? L - 1 : this.is - 1;
    z[i] = x; z[i + L] = x;
    const c = this.cS, H = L >> 1;
    let acc = 0;
    for (let k = 0; k < H; k++) acc += c[k] * (z[i + k] + z[i + L - 1 - k]);
    out[o] = acc;
    out[o + 1] = this.hc2 * z[i + this.K];
  }
  /* Entran dos, buf[o] y buf[o+1], y sale una, en dst[j]. */
  baja(buf, o, dst, j) {
    const nb = this.nb, z = this.zb;
    let i = this.ib;
    i = i === 0 ? nb - 1 : i - 1; z[i] = buf[o]; z[i + nb] = buf[o];
    i = i === 0 ? nb - 1 : i - 1; z[i] = buf[o + 1]; z[i + nb] = buf[o + 1];
    this.ib = i;
    const b = i + this.pad, c = this.cB, H = this.L >> 1, Lm = this.L - 1;
    let acc = 0;
    for (let q = 0; q < H; q++) acc += c[q] * (z[b + 2 * q] + z[b + 2 * (Lm - q)]);
    dst[j] = acc + this.hc * z[b + this.m];
  }
}
class Sobre {
  /* Una instancia por canal. `os` es 8 o 4: las tres etapas o las dos
     primeras, con la de arriba de cada uno redondeando su latencia. */
  constructor(os) {
    this.os = os === 4 ? 4 : 8;
    this.ne = this.os === 8 ? 3 : 2;
    this.st = [];
    for (let s = 0; s < this.ne; s++) this.st.push(new SobreMB(SOBRE_ETAPAS[s], s === this.ne - 1));
    // los escalones intermedios: 1, 2 y (a ×8) 4 muestras
    this.t = [];
    for (let s = 0; s < this.ne; s++) this.t.push(new Float64Array(1 << s));
  }
  limpiar() { for (let s = 0; s < this.ne; s++) this.st[s].limpiar(); }
  /* Una muestra entra y salen `os` en `out`. */
  sube(x, out) {
    const t = this.t, ne = this.ne;
    t[0][0] = x;
    for (let s = 0; s < ne; s++) {
      const src = t[s], dst = s === ne - 1 ? out : t[s + 1], e = this.st[s];
      for (let j = 0; j < src.length; j++) e.sube(src, j, dst, j * 2);
    }
  }
  /* Entran `os` y sale una. */
  baja(buf) {
    const t = this.t, ne = this.ne;
    for (let s = ne - 1; s >= 0; s--) {
      const src = s === ne - 1 ? buf : t[s + 1], dst = t[s], e = this.st[s];
      for (let j = 0; j < dst.length; j++) e.baja(src, j * 2, dst, j);
    }
    return t[0][0];
  }
}
/* `tanhR` · tangente hiperbólica RÁPIDA para las curvas que van a ×8.
   Fracción continua de Lambert de orden 7, con techo en el punto EXACTO donde
   vale 1 (`TANHR_X0`, ≈ 4,9718): continua, sin salto, error máximo 1e-4
   (−80 dB) y siete veces más rápida que `Math.tanh`. Hace falta porque a ×8
   una curva con dos `tanh` son dieciséis por muestra, y cronometrado era lo
   que más costaba del drive —90 de 140 ms por segundo estéreo—. */
const TANHR_X0 = (() => {
  const R = x => { const x2 = x * x; return x * (135135 + x2 * (17325 + x2 * (378 + x2))) / (135135 + x2 * (62370 + x2 * (3150 + x2 * 28))); };
  let lo = 4, hi = 6;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (R(m) < 1) lo = m; else hi = m; }
  return lo;
})();
function tanhR(x) {
  if (x >= TANHR_X0) return 1;
  if (x <= -TANHR_X0) return -1;
  const x2 = x * x;
  return x * (135135 + x2 * (17325 + x2 * (378 + x2))) / (135135 + x2 * (62370 + x2 * (3150 + x2 * 28)));
}

