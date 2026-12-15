/* ============================ COMPRESORES FET Y ÓPTICO ============================
   Los dos modelos de compresor con carácter de la casa: `CompFet` (a la manera
   del 1176) y `CompOptico` (a la manera del LA-2A). Los usan Compress —su
   MODELO— y el Labstrip —su FET y su OPTO—, y la interfaz los construye también
   en el hilo principal, desde ESTE MISMO TEXTO, para dibujar la curva del
   Labstrip (`compModelos()`): por eso van justo detrás de `tanhR`, que es lo
   único de fuera que usan, y acaban en una marca de fin que no se toca.
   Una muestra estéreo por llamada, estéreo enlazado, sin latencia; el anfitrión
   pone la mezcla en paralelo, ESCUCHAR y el medidor.
   ========================================================================== */
/* ============================================================================
   COMPRESOR FET · a la manera del 1176 (UREI / Universal Audio)
   Un compresor de REALIMENTACIÓN: el detector escucha la salida de la célula,
   no la entrada, y de ahí sale todo lo que hace que suene a eso —el umbral es
   fijo y la ENTRADA empuja contra él, la ratio la pone la ganancia del lazo y
   se ablanda sola cerca del umbral, el ataque se acelera con los transitorios
   grandes—. No hay umbral ni rodilla que tocar: los pone el circuito.

   De dónde sale cada pieza (medido todo con medir.mjs; NOTAS.md tiene la tabla):
   · El LAZO, la ley del FET, los botones de ratio y TODOS: Noob CompressorLab
     (MIT/Apache-2.0), src/dsp/fet/compressor.rs —`Loop::for_ratio`,
     `Compressor::process`, `fet_db`— y la ley de
     noob-electrical-components-fet-variable-resistor (`attenuation_db`,
     `conductance_ratio`, `conductance_modulation`), que siguen
     research/1176.md §3.5–3.7 y §7.3–7.6.
   · La memoria del release (dos caminos), la cota suave del vaivén del canal
     y la idea de que el lazo en tiempo discreto tiene un polo que hay que
     vigilar: WetCompressor (MIT, Ronald Klarenbeek), source/fetcore.h
     —`Sidechain`, `FETGainCell::process`—, cambiadas donde se dice.
   · Lo que NO está en ninguno de los dos y se ha escrito aquí: la carga del
     condensador resuelta en implícito (sin el sobrepaso que da la versión
     explícita), el pico entre muestras del rectificador y la memoria que sólo
     se llena mientras el detector conduce.

   Calibración: con la ENTRADA a 0 dB el umbral de 4:1 cae en −15 dBFS de pico
   (−14,4 medido, a 1 kHz). Todo lo demás del circuito va referido a ese
   umbral con las distancias de Noob: el vaivén de referencia del FET 16 dB
   por encima y el codo de los amplificadores 30 dB por encima. Así, con los
   mandos de fábrica, una mezcla a −18 dBFS RMS se comprime 3,6 dB de media.

   El modelo no sobremuestrea ni retrasa: lo corre a ×4 quien lo usa en el
   hilo de audio, con `CompSobre` (detrás de la marca de fin). A la
   frecuencia base, medido con un seno de 5 kHz a 20 dB de reducción, el
   aliasing quedaba por debajo de −73 dB con los tiempos de fábrica (TODOS,
   −63) y de −60 con los más rápidos (TODOS, −53). Ver NOTAS.md.
   Piezas de la casa que usa: `tanhR`.
   ========================================================================== */
const FET_NP = Math.LN10 / 20;               // nepers por dB: exp(FET_NP·dB) es la ganancia lineal
/* Ratio en el ARRANQUE de la compresión, por botón: 4, 8, 12, 20 y TODOS.
   En un lazo realimentado la ratio no es un número del circuito: es 1 + L, la
   ganancia del lazo, y L = S·V_T·FET_NP en el arranque (research/1176.md §3.7),
   así que la polarización de los diodos V_T se despeja de la ratio. Por encima
   L cambia con la ley del FET: medidas entre 6 y 16 dB sobre el umbral salen
   4,3 · 7,4 · 10,4 · 16,4 (Noob midió 4,4 · 7,4 · 10,4 · 16,3). TODOS arranca
   en 20 y no en 16 como en Noob: con 16 y la caída de la fuente la pendiente
   entre 6 y 16 dB sobre el umbral salía 9,0, y el aparato da «entre 12 y 20»
   (manual UA, p. 22); con 20 sale 10,1. */
const FET_ONSET = [4, 8, 12, 20, 20];
const FET_UMBRAL4 = -15;                     // dBFS de pico en la toma, 4:1, ENTRADA a 0 dB
/* El umbral SUBE con la ratio: 5 a 7 dB de 4:1 a 20:1 según las fuentes
   (Robjohns −32/−25 dBm, Waves −18/−12 dBFS); Noob reparte 6 en tres escalones. */
const FET_ESCALON = [0, 1.5, 3, 6];
/* La ley del FET: G(v) = −Gmax·(1 − e^(−S·v/Gmax)), S = Gmax, así que v0 = 1 V
   y G(v) = Gmax·(1 − e^−v). Casi lineal cerca del corte y con meseta donde la
   resistencia del canal ya no baja contra los 27 kΩ de serie. 48 dB de meseta
   (Noob; research estima 35–40), 32 con TODOS. */
const FET_GMAX = 48, FET_GMAX_TODOS = 32;
/* TODOS: los botones cortocircuitan la escalera de polarización y el punto de
   reposo de la puerta se va de −2,0 a −3,2 V (GroupDIY, «Urei 1176 Slam
   Mode»): el condensador tiene que cargar 1,2 V antes de que el FET conduzca.
   De ahí el umbral más alto, el retraso del ataque y la meseta. */
const FET_VOFF_TODOS = 1.2;
/* El condensador de ataque lleva (1 + L) veces el mando: el lazo carga el
   condensador 1 + L veces más deprisa que su RC, y con L = 3 (4:1) el mando
   queda en lo que se MIDE. Medido a 10 dB de reducción en 4:1 (63 %, ráfaga de
   10 kHz): 20 µs → 42, 128 → 125, 800 → 583 µs. Con 20:1 el lazo tiene más
   ganancia y el mismo mando ataca de tres a cuatro veces más rápido. */
const FET_K_ATK = 4;
/* Los diodos del rectificador no conducen de golpe: rodilla cuadrática de
   0,25 V en su tensión. Como V_T crece con la ratio, la misma anchura en
   voltios es más estrecha en dB con 20:1: rodilla blanda en 4:1 y dura en
   20:1, que es lo que enseña la curva de UREI (Moore 2012, fig. 1). Medido en
   4:1: los 3 primeros dB sobre el umbral a 2,8:1 y a 10 dB, 4,4:1. Noob, sin
   esto, no tiene rodilla: sus 3 primeros dB salen un 8 % MÁS duros que a
   10 dB (su docs/BENCHMARK.md). */
const FET_RODILLA = 0.25;
/* MEMORIA del release: «más rápido después de un transitorio, más lento
   después de compresión sostenida» (manual UA, p. 15, y lo que repiten todas
   las emulaciones), sin un solo número publicado. WetCompressor lo hace con
   dos caminos en paralelo, pero los carga los dos con el mismo ataque, así que
   un golpe suelto llena el lento igual que un sostenido y el release no
   depende de la duración. Aquí hay una memoria que se llena en 0,3 s sólo
   mientras el detector conduce y se vacía tres veces más despacio que el
   release, y cuando el detector deja de conducir el condensador descarga
   hacia la mitad de ella en vez de hacia cero. Medido a 10 dB (63 %), con el
   release a 235 ms: 280 ms tras un golpe de 20 ms, 571 ms tras un segundo
   sostenido. */
const FET_MEM_CARGA = 0.3;                   // s
const FET_MEM_REL = 3;                       // la memoria suelta FET_MEM_REL veces más despacio
const FET_MEM_PESO = 0.5;                    // fracción de la carga que la memoria sostiene
const FET_MEM_ACTIVO = 0.03;                 // s que el detector cuenta como «comprimiendo» tras la última carga
/* TODOS: la fuente cede con la compresión sostenida y el desplazamiento
   crece con una versión lenta de la carga (Noob: 100 ms, 0,32). Medido: 0,7 dB
   de deriva en el primer segundo (research/1176.md §8.3 pide más de 0,5). */
const FET_SAG_T = 0.1, FET_SAG_K = 0.32;
/* El canal del FET cambia de resistencia con la tensión que tiene encima, que
   es la SALIDA del divisor (su drenador), no la entrada: término par e impar
   de Noob para la revisión LN (0,04 y 0,10), con el vaivén a la mitad por el
   circuito LN y referido a 16 dB sobre el umbral. WetCompressor toma el
   vaivén de la entrada de la célula y por eso su distorsión crece sin parar
   con la entrada (2,9 % a 19 dB); el aparato publica menos de 0,5 % limitando
   (manual UA, p. 38). Medido aquí, 1 kHz y release de 1,1 s: 0,23 % a 10 dB y
   0,39 % a 20 dB. Con TODOS el término par se multiplica por 5·(1 + v/2)
   (Noob: la anulación del medio vaivén en la puerta deja de funcionar). */
const FET_X0 = 16;
const FET_A2 = 0.04, FET_A3 = 0.10;
/* Previo (la toma del detector) y etapa de salida en clase A: tanh con el codo
   30 dB sobre el umbral —la distancia que tienen en Noob—, y la etapa de
   salida con un término cuadrático (un solo transistor, clase A: segundo
   armónico; research/1176.md §3.4). Noob los pone a 1 dB dentro de la tanh a
   0 dBFS, que en su calibración son +22 dBm: medido, 2,9 % de THD donde el
   aparato publica 0,5 %; con el codo aquí, 0,37 %.
   WetCompressor pone una salida en contrafase (tercer armónico), que es la de
   la revisión F; la C–E es de un solo transistor. */
const FET_X_AMP = 30;
const FET_C_LIN = -0.03;
/* Transformador de salida: −2 dB a 20 Hz (GroupDIY, «UA 5002 for 1176»);
   un paso alto de dos polos a 17,5 Hz lo da, con −0,15 dB a 40 Hz. Hace
   también de bloqueador de continua de todo lo asimétrico de antes. Y la
   inclinación brillante que describe Robjohns (SOS, 2001): +0,8 dB por
   encima de 6 kHz (Noob, LN), de primer orden. */
const FET_HP_SAL = 17.5, FET_Q_SAL = Math.SQRT1_2;
const FET_TILT_HZ = 6000, FET_TILT_DB = 0.8;

/* Los diodos, con su rodilla, y su pendiente. */
function fetDiodo(x) {
  const K = FET_RODILLA;
  return x <= -K / 2 ? 0 : x >= K / 2 ? x : (x + K / 2) * (x + K / 2) / (2 * K);
}
function fetDiodoD(x) {
  const K = FET_RODILLA;
  return x <= -K / 2 ? 0 : x >= K / 2 ? 1 : (x + K / 2) / K;
}
/* EL PICO ENTRE MUESTRAS. Un detector de pico que sólo ve muestras ve crestas
   distintas según dónde caiga la rejilla: un seno de 5 kHz a 48 kHz tiene
   crestas muestreadas que bailan 0,32 dB, y un ataque rápido las sigue. Eso
   modula la ganancia a la frecuencia del batido (2 kHz) y era lo que más
   aliasing hacía: −51 dB con los tiempos más rápidos en 4:1. Con tres muestras, si
   la del medio es un máximo local, un seno queda determinado ENTERO:
   A² = (h1² − h0·h2)/(1 − c²), c = (h0 + h2)/(2·h1). Exacto a cualquier fase;
   mal condicionado a baja frecuencia (c → 1), donde la parábola por los tres
   puntos ya es exacta (0,001 dB a 2 kHz). Con esto, −62 dB (sólo con la
   parábola, −59). No añade latencia: el pico que se estima es el que acaba
   de pasar. */
function fetPico(h0, h1, h2) {
  let pk = h2 < 0 ? -h2 : h2;
  const a1 = h1 < 0 ? -h1 : h1;
  if (a1 > 0 && a1 >= (h0 < 0 ? -h0 : h0) && a1 >= pk) {
    const c = (h0 + h2) / (2 * h1);
    let v;
    if (c > 0.95) {
      const pa = 0.5 * (h0 + h2) - h1, pb = 0.5 * (h2 - h0);
      v = pa !== 0 ? h1 - pb * pb / (4 * pa) : h1; if (v < 0) v = -v;
    } else {
      const q = h1 * h1 - h0 * h2;
      v = Math.sqrt((q > 0 ? q : 0) / (1 - c * c)); if (v > 2 * a1) v = 2 * a1;
    }
    if (v > pk) pk = v;
  }
  return pk;
}

class CompFet {
  constructor(sr) {
    this.sr = sr;
    this.p = { fIn: 0, fOut: 0, fAtk: 128, fRel: 235, fRat: 0, hp: 20 };
    this.aSuave = 1 - Math.exp(-1 / (0.01 * sr));
    this.aMemC = 1 - Math.exp(-1 / (FET_MEM_CARGA * sr));
    this.aSag = 1 - Math.exp(-1 / (FET_SAG_T * sr));
    this.nActivo = Math.round(FET_MEM_ACTIVO * sr);
    {
      const w = 2 * Math.PI * FET_HP_SAL / sr, c = Math.cos(w), al = Math.sin(w) / (2 * FET_Q_SAL), a0 = 1 + al;
      this.hb0 = (1 + c) / 2 / a0; this.hb1 = -(1 + c) / a0; this.hb2 = this.hb0;
      this.ha1 = -2 * c / a0; this.ha2 = (1 - al) / a0;
    }
    this.tA = Math.exp(-2 * Math.PI * FET_TILT_HZ / sr);
    this.tK = Math.pow(10, FET_TILT_DB / 20) - 1;
    this.uEsc = 0.5 / Math.pow(10, (FET_UMBRAL4 + FET_X0) / 20);    // LN: medio vaivén
    this.xAmp = Math.pow(10, (FET_UMBRAL4 + FET_X_AMP) / 20);
    this.reset();
    this.set(this.p);
  }
  reset() {
    this.v = 0; this.vs = 0; this.vSag = 0; this.activo = 0; this.cuenta = 0;
    this.E = 1; this.g = 1;
    this.hp1 = 0; this.hpY = 0; this.h1 = 0; this.h2 = 0;
    this.x2L = 0; this.x2R = 0;
    this.z1L = 0; this.z2L = 0; this.z1R = 0; this.z2R = 0;
    this.tL = 0; this.tR = 0;
    this.yL = 0; this.yR = 0; this.gr = 0; this.det = 0;
    /* El primer `set` después de construir o de `reset` se aplica de golpe:
       si se deslizara desde los valores de fábrica, cada render empezaría con
       10 ms de rampa de ENTRADA y SALIDA. */
    this.frio = true;
  }
  set(p) {
    for (const k in p) this.p[k] = +p[k];
    const q = this.p, sr = this.sr;
    const r = Math.max(0, Math.min(4, Math.round(q.fRat)));
    const vt20 = (FET_ONSET[3] - 1) / (FET_NP * FET_GMAX);
    if (r < 4) {
      const vt = (FET_ONSET[r] - 1) / (FET_NP * FET_GMAX);
      this.vtT = vt; this.kT = vt / Math.pow(10, (FET_UMBRAL4 + FET_ESCALON[r]) / 20);
      this.voT = 0; this.gmT = FET_GMAX;
    } else {
      // TODOS: la escalera de 20:1, la polarización entre medias y el desplazamiento
      this.kT = vt20 / Math.pow(10, (FET_UMBRAL4 + FET_ESCALON[3]) / 20);
      this.vtT = (FET_ONSET[4] - 1) / (FET_NP * FET_GMAX_TODOS) - FET_VOFF_TODOS;
      this.voT = FET_VOFF_TODOS; this.gmT = FET_GMAX_TODOS;
    }
    this.gInT = Math.pow(10, q.fIn / 20);
    this.gOutT = Math.pow(10, q.fOut / 20);
    const tA = Math.max(1e-6, FET_K_ATK * q.fAtk * 1e-6), tR = Math.max(1e-3, q.fRel * 1e-3);
    this.aA = 1 - Math.exp(-1 / (tA * sr));
    this.aR = 1 - Math.exp(-1 / (tR * sr));
    this.aMemR = 1 - Math.exp(-1 / (FET_MEM_REL * tR * sr));
    const wc = Math.max(10, q.hp) * 2 * Math.PI / sr;
    this.aHp = 1 / (1 + wc);
    if (this.frio) {
      this.k = this.kT; this.vt = this.vtT; this.vo = this.voT; this.gm = this.gmT;
      this.gIn = this.gInT; this.gOut = this.gOutT;
    }
  }
  paso(xL, xR, clave, hayClave) {
    this.frio = false;
    /* Los mandos se deslizan en 10 ms: un botón de ratio mueve la polarización
       de 0,54 a 3,4 V, y de golpe es un escalón de ganancia (el aparato tuvo
       que añadir una resistencia de 10 MΩ para no chascar; manual UA, p. 32). */
    const as = this.aSuave;
    this.k += (this.kT - this.k) * as; this.vt += (this.vtT - this.vt) * as;
    this.gm += (this.gmT - this.gm) * as;
    /* Al entrar en TODOS o salir de él, el condensador y la memoria se mueven
       con el desplazamiento: lo que decide la reducción es v − v_off, y si el
       desplazamiento se deslizara solo, con un tono 12 dB sobre el umbral de
       4:1 la reducción caía 2,3 dB en el primer medio milisegundo (de 9,6 a
       7,3): un escalón. Moviéndolos, el paso a TODOS lleva 20 ms. */
    let dvo = (this.voT - this.vo) * as;
    if (dvo > -1e-9 && dvo < 1e-9) dvo = this.voT - this.vo;      // llegar, sin cola de subnormales
    if (dvo !== 0) {
      this.vo += dvo;
      if (this.v > 0) { this.v += dvo; if (this.v < 0) this.v = 0; }
      if (this.vs > 0) { this.vs += dvo; if (this.vs < 0) this.vs = 0; }
    }
    this.gIn += (this.gInT - this.gIn) * as; this.gOut += (this.gOutT - this.gOut) * as;

    /* ENTRADA es el atenuador delante de la célula: con el umbral fijo, subirla
       comprime más. También empuja la clave externa, que pasa por una célula
       GEMELA —la segunda unidad de un par enlazado con el 1176SA—: así el lazo
       sigue cerrado, y la misma clave da la misma reducción que daría la señal
       propia al mismo nivel. Sin la gemela el lazo quedaría abierto y la curva
       sería 1 + L veces más empinada: 19 dB de reducción por dB en 20:1. */
    const gIn = this.gIn;
    const xiL = xL * gIn, xiR = xR * gIn;
    // un solo detector, con los dos canales sumados a mono (regla de la casa)
    const d = hayClave ? clave * gIn : 0.5 * (xiL + xiR);
    const h = this.aHp * (this.hpY + d - this.hp1);
    this.hp1 = d; this.hpY = h;
    const pk = fetPico(this.h2, this.h1, h);
    this.h2 = this.h1; this.h1 = h;
    const A = this.k * pk;                  // lo que llega a los diodos con la célula abierta

    /* --- EL CONDENSADOR DE TIEMPOS ---
       Descarga siempre por la resistencia de release —hacia cero, o hacia la
       memoria cuando el detector calla—; carga por la de ataque cuando los
       diodos conducen. La carga se resuelve en
       IMPLÍCITO: la tensión de los diodos depende de la ganancia que resulta de
       la propia carga, y en explícito, con un lazo de ganancia L y el ataque de
       una muestra, el condensador salta a (1 + L) veces lo que hacía falta —
       medido: 36 dB en la primera muestra de un escalón que se quedaba en 10—.
       WetCompressor lo evita limitando el ataque a 0,22 por muestra (0,09 ms a
       44,1 kHz, y sólo vale para su 4:1); Noob sobremuestrea ×2, pero con
       20:1 y el ataque más rápido a·(1 + L) sigue en 8 (cuenta, no medida). Un paso de Newton linealizando en la muestra anterior, y hasta
       tres más con la ley exacta cuando el paso es grande (un transitorio):
       contra la misma ecuación resuelta por bisección, 0,3 dB en la peor
       muestra de escalones de 10 y 30 dB en 4:1 y 20:1; con un solo paso eran
       13,5. */
    const pT = this.vo * (1 / FET_VOFF_TODOS);      // 0 con un botón, 1 con TODOS (se desliza)
    const vo = this.vo + FET_SAG_K * this.vSag * pT;
    /* Mientras los diodos conducen (han cargado hace menos de 30 ms) el
       condensador descarga hacia cero, como el RC: entre dos crestas de un
       bajo sostenido tiene que caer entero, porque ese rizado ES la
       distorsión del 1176 con los tiempos rápidos. Retenido por la memoria
       también ahí, a 50 Hz daba 7,9 veces la del release lento y no las diez
       que pide research/1176.md §8.4; así, 10,1. Sólo cuando el detector
       calla la memoria sostiene. */
    const vm = this.activo > 0 ? 0 : FET_MEM_PESO * this.vs;
    let v = this.v;
    const vPrev = v;
    if (v > vm) v = vm + (v - vm) * (1 - this.aR);
    const gP = this.g, EP = vPrev > vo ? this.E : 1;
    const dP = vPrev >= vo ? -gP * FET_NP * this.gm * EP : 0;   // dg/dv por la derecha
    const vt = this.vt;
    {
      let gv = gP + dP * (v - vPrev); if (gv < 0) gv = 0;
      const dv = A * gv - vt;
      const e = fetDiodo(dv);
      if (e > v) {
        const a = this.aA;
        const ed = fetDiodoD(dv) * A * dP;                    // de/dv, negativa
        let vn = (v + a * (e - ed * v)) / (1 + a - a * ed);
        if (vo > 0 && vPrev < vo && vn > vo) {
          // cruza el desplazamiento de TODOS: se vuelve a linealizar en el codo
          const d2 = A - vt, e2 = fetDiodo(d2), ed2 = fetDiodoD(d2) * A * (-FET_NP * this.gm);
          vn = (v + a * (e2 - ed2 * vo)) / (1 + a - a * ed2);
          if (vn < vo) vn = vo;
        }
        for (let it = 0, paso = vn - v; it < 3 && (paso > 0.005 || paso < -0.005); it++) {
          const E2 = Math.exp(vo - vn), g2 = Math.exp(-FET_NP * this.gm * (1 - E2));
          const d2 = A * g2 - vt, e2 = fetDiodo(d2), ed2 = fetDiodoD(d2) * A * (-g2 * FET_NP * this.gm * E2);
          paso = -(vn - v - a * (e2 - vn)) / (1 + a - a * ed2);
          vn += paso; if (vn < v) vn = v;
        }
        v = vn;
        this.activo = this.nActivo;
      } else if (this.activo > 0) this.activo--;
    }
    if (v < 1e-9) v = 0;
    this.v = v;
    /* La memoria sólo se llena mientras los diodos han conducido hace menos de
       30 ms: si se llenara desde el condensador también durante el release, un
       golpe suelto con el release largo acabaría con cola de sostenido
       (medido: 2,3 s en vez de 1,3 con el release a 1,1 s). */
    if (this.activo > 0 && v > this.vs) this.vs += this.aMemC * (v - this.vs);
    else { this.vs -= this.aMemR * this.vs; if (this.vs < 1e-9) this.vs = 0; }
    this.vSag += this.aSag * (v - this.vSag); if (this.vSag < 1e-9) this.vSag = 0;

    // --- la ley del FET: reducción y conductancia del canal ---
    let gr = 0, E = 1;
    if (v > vo) { E = Math.exp(vo - v); gr = this.gm * (1 - E); }
    const w = Math.exp(FET_NP * gr) - 1;            // conductancia / (1/27 kΩ)
    this.E = E; this.g = 1 / (1 + w); this.gr = gr;
    this.det = h * this.g;                          // lo que oye el detector: la toma, a mono

    /* --- LA CÉLULA, por canal: el divisor con el canal que se mueve con su
       propio vaivén (el de la muestra anterior: con el de ésta el divisor
       dependería de su propia salida). La cota suave es la de WetCompressor
       pero sin el |u| —u/(1+|u|) no es derivable en el cero, y con TODOS
       aliasaba 7 dB más que u/√(1+u²)—. */
    const a2 = FET_A2 * (1 + pT * (5 * (1 + 0.5 * v) - 1)), a3 = FET_A3;
    const ue = this.uEsc;
    let u = this.x2L * ue; u = u / Math.sqrt(1 + u * u);
    const x2L = xiL / (1 + w * (1 + a2 * u + a3 * u * u));
    u = this.x2R * ue; u = u / Math.sqrt(1 + u * u);
    const x2R = xiR / (1 + w * (1 + a2 * u + a3 * u * u));
    this.x2L = x2L; this.x2R = x2R;

    // --- previo, SALIDA (delante de la etapa de salida, como en el aparato),
    //     etapa de salida en clase A, transformador e inclinación ---
    const gO = this.gOut, X = this.xAmp;
    let yl = X * tanhR(x2L / X) * gO;
    let yr = X * tanhR(x2R / X) * gO;
    let t = tanhR(yl / X); yl = X * (t + FET_C_LIN * t * t);
    t = tanhR(yr / X); yr = X * (t + FET_C_LIN * t * t);
    let o = this.hb0 * yl + this.z1L;
    this.z1L = this.hb1 * yl - this.ha1 * o + this.z2L; this.z2L = this.hb2 * yl - this.ha2 * o; yl = o;
    o = this.hb0 * yr + this.z1R;
    this.z1R = this.hb1 * yr - this.ha1 * o + this.z2R; this.z2R = this.hb2 * yr - this.ha2 * o; yr = o;
    this.tL = this.tA * this.tL + (1 - this.tA) * yl; yl += this.tK * (yl - this.tL);
    this.tR = this.tA * this.tR + (1 - this.tA) * yr; yr += this.tK * (yr - this.tR);
    this.yL = yl; this.yR = yr;

    // red de seguridad: un NaN en un estado recursivo se queda a vivir en él
    if (++this.cuenta >= 128) {
      this.cuenta = 0;
      if (!Number.isFinite(this.v + this.vs + this.vSag + this.z1L + this.z2L + this.z1R + this.z2R
        + this.tL + this.tR + this.x2L + this.x2R + this.hpY + this.h1 + this.h2)) this.reset();
    }
  }
}

