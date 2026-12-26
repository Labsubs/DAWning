/* ============================================================================
   FIN Y PING · lo que tiene TODO procesador, en un solo sitio
   Un AudioWorkletNode sigue vivo mientras su process() devuelva true, aunque
   no tenga ni una conexión: el motor lo desconecta al reconstruir el grafo y
   el procesador sigue corriendo sobre silencio —y el medidor de pico sigue
   publicando sesenta veces por segundo—. Medido (20-sep-2026): tras veinte
   reconstrucciones, 23 Raids, 23 Filtr y 122 medidores donde tenía que haber
   uno de cada. Así que TODO procesador atiende un mensaje `fin` y a partir de
   él devuelve false, que es lo único que lo suelta.
   Va en un solo sitio y no clase a clase: envolviendo registerProcessor, un
   procesador nuevo nace con ello sin que nadie se acuerde. La subclase hereda
   los `parameterDescriptors` por la cadena de constructores, y el oyente va
   por addEventListener para no pisar el `onmessage` de cada clase.

   Y EL `ping` VIENE AQUÍ POR LO MISMO (22-sep-2026). Estaba escrito
   veintisiete veces, una por procesador y todas iguales: es protocolo puro
   —no toca el estado de nadie y no admite variantes—. Quien lo espera es
   `sincronizarWorklets()` antes de exportar, así que un procesador nuevo que
   se olvidara del `ping` no se oía: hacía que la exportación agotara sus cinco
   segundos de plazo y siguiera. Aquí no se puede olvidar.

   LO QUE NO SUBE: el `{t:'p'}`. Parece igual de repetido, pero escribe en el
   `this.p` de cada clase y no todas hacen lo mismo —unas marcan `dirty`,
   Revival vacía sus líneas al cambiar de algoritmo—. Un envoltorio que
   escribiera a escondidas dentro de la subclase es justo lo que hace ilegible
   un envoltorio. Se queda donde se ve.
   ========================================================================== */
/* La cola vacía de los motores que programan eventos por muestra. Uno solo y
   congelado: lo comparten los cinco y sólo se lee. Ver `SIN_EVENTOS` en los
   `process()` de Raids, Surgeon, HarmOSC, FMDrums y Modulor. */
const SIN_EVENTOS = Object.freeze([]);
/* BLOQUE_MAX · el bloque más grande que puede pedir un process() (29-nov-2026,
   fase 1 del motor nativo: `claude/electron-motor.md`). Web Audio llamaba
   siempre con 128 muestras y varios procesadores reservaban búferes de 128;
   con `renderSizeHint` y con el motor nativo el bloque puede ser otro (hasta
   2048 el buffer del aparato), y un búfer de 128 escribía fuera: NaN. Los
   búferes de trabajo se reservan a BLOQUE_MAX y se recorren hasta `n`, el
   largo del bloque de verdad; con 128 suenan igual bit a bit.
   `probar_cuanto` lo comprueba con bloques de 32 a 1024. */
const BLOQUE_MAX = 8192;
/* EL PEDAL DE SOSTENIDO (CC 64), como ORIGEN de modulación. Es protocolo y una
   cifra por procesador que nadie más escribe (`__sus`, y `__susS`, alisada),
   así que va en el envoltorio como el `fin`: el que lo quiera como origen lo
   lee con `mpeFuente` —las matrices— o directamente —Modulor—, y los que no
   lo usan no se enteran. Llega con su trama (`f`) desde los clips, sin ella
   desde un teclado; se aplica al empezar el bloque en que cae —un pedal como
   origen no necesita más— y se alisa con 6 ms para que pisarlo no chasque. El
   `panic` lo levanta. */
let SUS_K = 0;
function susRecibir(pr, m) {
  if (m.f == null) { pr.__sus = +m.v || 0; return; }
  const q = pr.__susQ; let i = q.length;
  while (i > 0 && q[i - 1].f > m.f) i--;
  q.splice(i, 0, { f: m.f, v: +m.v || 0 });
}
function susPaso(pr) {
  const q = pr.__susQ, lim = currentFrame + 128;
  let i = 0;
  while (i < q.length && q[i].f < lim) { pr.__sus = q[i].v; i++; }
  if (i) q.splice(0, i);
  if (!SUS_K) SUS_K = 1 - Math.exp(-128 / (0.006 * sampleRate));
  const d = pr.__sus - pr.__susS;
  pr.__susS = Math.abs(d) < 1e-5 ? pr.__sus : pr.__susS + d * SUS_K;
}
{
  const registrar = registerProcessor;
  globalThis.registerProcessor = (nombre, Clase) => {
    class ConFin extends Clase {
      constructor(o) {
        super(o);
        this.__fin = false;
        this.__sus = 0; this.__susS = 0; this.__susQ = [];
        this.port.addEventListener('message', e => {
          const m = e.data; if (!m) return;
          if (m.t === 'fin') this.__fin = true;
          else if (m.t === 'ping') this.port.postMessage({ t: 'pong' });
          else if (m.t === 'sus') susRecibir(this, m);
          else if (m.t === 'panic') { this.__sus = 0; this.__susQ.length = 0; }
        });
        this.port.start();
      }
      process(...a) {
        if (this.__fin) return false;
        if (this.__susQ.length || this.__susS !== this.__sus) susPaso(this);
        return super.process(...a);
      }
    }
    return registrar(nombre, ConFin);
  };
}
/* ============================================================================
   DAWning · motor de audio (AudioWorkletGlobalScope)
   ----------------------------------------------------------------------------
   WarpProcessor  — un nodo por pista de audio. Reproduce clips con timestretch
                    en tiempo real mediante tres algoritmos seleccionables.
   BitProcessor   — cuantizador de profundidad de bits en el máster.
   ========================================================================== */

/* `fft` vive en el bloque compartido y se inyecta: la usan el Phase Vocoder,
   aquí, y la resíntesis de Texcel, en el hilo principal. */

const TWO_PI = Math.PI * 2;
function wrapPi(x) { return x - TWO_PI * Math.round(x / TWO_PI); }

/* ============================================================================
   PHASE VOCODER · lo que comparten el Flux y VariPitch
   ----------------------------------------------------------------------------
   Hay tres phase vocoders en el worklet: el del Flux (`Voice.genPV`), el
   Phase Vocoder Duo del Flux (`Voice.genPVDuo`) y el modo PRECISO de
   VariPitch (`VpPV`). NO son el mismo algoritmo: los dos del Flux ESTIRAN el
   tiempo propagando la fase de cada bin a otro salto de síntesis, y el de
   VariPitch MUEVE EL TONO trasladando cada región de pico a otro bin y
   heredando su rotación. Lo que de verdad es igual, y por eso vive aquí:

   · `pvEnvolvente` — la envolvente espectral por media móvil de ±A bins, la
     que usan los FORMANTES de los tres (A = 12 en los de 2048 puntos; el Duo
     la escala con su FFT para que mida los mismos hercios).
   · `pvDeformar` — la envolvente pre-deformada y vuelta a aplicar para que,
     tras el remuestreo de la transposición, aterrice donde estaba (los dos
     del Flux; VariPitch la aplica dentro de su traslado de picos).
   · `pvRegiones` — los picos y la región de influencia de cada uno, para el
     bloqueo de fase de Laroche y Dolson (los dos del Flux; el de VariPitch
     busca los picos con otra regla —`>=` y un suelo— y no se ha tocado:
     igualarlas cambiaría cómo suena VariPitch).

   Sacadas BIT A BIT: `probar_flux_motores` renderiza el Phase Vocoder del Flux
   con formantes y con bloqueo, y VariPitch PRECISO con formantes, contra el
   archivo de antes, y exige las mismas muestras.
   ========================================================================== */
function pvEnvolvente(mag, env, H, A) {
  let acc = 0, cnt = 0;
  for (let k = 0; k <= A && k < H; k++) { acc += mag[k]; cnt++; }
  for (let k = 0; k < H; k++) {
    env[k] = acc / cnt;
    const mete = k + A + 1, saca = k - A;
    if (mete < H) { acc += mag[mete]; cnt++; }
    if (saca >= 0) { acc -= mag[saca]; cnt--; }
  }
}
/* el remuestreo posterior lleva el bin k a k·pitch, así que la envolvente
   que hay que poner en k es la que debe acabar en k·pitch */
function pvDeformar(mag, env, nue, H, cantidad, pitch) {
  for (let k = 0; k < H; k++) {
    const x = k * pitch;
    if (x >= H - 1) { nue[k] = env[H - 1]; continue; }
    const i = x | 0, f = x - i;
    nue[k] = env[i] * (1 - f) + env[i + 1] * f;
  }
  for (let k = 0; k < H; k++) {
    const e = env[k];
    if (e < 1e-9) continue;
    const corregido = mag[k] * (nue[k] / e);
    mag[k] = mag[k] * (1 - cantidad) + corregido * cantidad;
  }
}
/* `pico[k]` = el bin del pico que manda en k; el valle entre dos picos
   reparte la región. */
function pvRegiones(mag, pico, H) {
  let ult = 0;
  for (let k = 0; k < H; k++) {
    const esPico = mag[k] > 1e-9
      && (k < 1 || mag[k] > mag[k - 1]) && (k < 2 || mag[k] > mag[k - 2])
      && (k >= H - 1 || mag[k] > mag[k + 1]) && (k >= H - 2 || mag[k] > mag[k + 2]);
    pico[k] = esPico ? k : -1;
    if (esPico) {
      if (ult !== k) {
        let vmin = k, vmag = Infinity;
        for (let j = ult; j <= k; j++) if (mag[j] < vmag) { vmag = mag[j]; vmin = j; }
        for (let j = ult; j < vmin; j++) pico[j] = ult;
        for (let j = vmin; j < k; j++) pico[j] = k;
      }
      ult = k;
    }
  }
  for (let j = ult; j < H; j++) pico[j] = ult;
}

/* ---------- Voz: un clip sonando ---------- */
const RB = 32768, RM = RB - 1;   // buffer circular de salida (potencia de 2)
const VENTANAS = new Map();      // ventanas de Hann compartidas, por tamaño
const SINCS = new Map();         // bancos polifásicos anti-alias, por transposición

class Voice {
  constructor(nch) {
    this.nch = nch;
    this.rb = []; for (let c = 0; c < nch; c++) this.rb.push(new Float32Array(RB));
    this.acc = []; for (let c = 0; c < nch; c++) this.acc.push(new Float32Array(8192));
    /* Los buffers del phase vocoder se reservan aquí, no en start().
       N es siempre 2048 para el PV, así que no hay motivo para reasignar ocho
       Float32Array (64 KB) en cada arranque de clip — que ocurre dentro de
       process(), con un presupuesto de 2,6 ms por bloque. */
    const PVN = 2048, PVH = (PVN >> 1) + 1;
    this.re = []; this.im = []; this.prevPhase = []; this.sumPhase = [];
    this.mag = []; this.phs = []; this.prevMag = []; this.env = []; this.envN = [];
    this.picoDe = [];
    for (let c = 0; c < nch; c++) {
      this.re.push(new Float32Array(PVN)); this.im.push(new Float32Array(PVN));
      this.prevPhase.push(new Float32Array(PVH)); this.sumPhase.push(new Float32Array(PVH));
      this.mag.push(new Float32Array(PVH)); this.phs.push(new Float32Array(PVH));
      this.prevMag.push(new Float32Array(PVH));
      this.env.push(new Float32Array(PVH)); this.envN.push(new Float32Array(PVH));
      this.picoDe.push(new Int16Array(PVH));
    }
    this.win = null; this.winN = 0;
    this.svf = new Float32Array(nch * 2);   // filtro S950
    this.decCnt = new Float32Array(nch); this.decHold = new Float32Array(nch);
    /* Del disco (CLIPS DEL DISCO): la fuente es un `fid` y no un array, y la
       voz se queda con la página que está leyendo —de `pa` a `pe`—. */
    this.dfid = 0; this.pa = 0; this.pe = 0; this.pL = null; this.pR = null;
    this.pNo = -1; this.fNo = -1; this.tarde = false;
    /* Percusivo y Vinilo leen la fuente DIRECTA, sin ventanas (`dir`); el
       Phase Vocoder Duo reserva sus dos FFT la primera vez que una voz lo
       toca (`d2`): con 2 × 16 voces por pista, reservarlas siempre serían
       cinco megas por pista que casi nadie usa. Las voces ya nacen en
       `acquire()`, dentro de process(), y se reciclan; esto igual. */
    this.dir = false; this.d2 = null;
    /* El Duo por etapas (8-dic-2026): `pre`, las vueltas del pre-roll que
       faltan; `st`, el estiramiento del evento. Ver `duoPaso`. */
    this.pre = 0; this.st = 1;
  }

  /* La ventana solo se lee, nunca se escribe fuera de aquí, así que todas las
     voces comparten una por tamaño. Antes cada arranque de clip la recalculaba:
     hasta 8192 Math.cos dentro de process(). */
  makeWin(N) {
    if (this.winN === N) return;
    let w = VENTANAS.get(N);
    if (!w) {
      w = new Float32Array(N);
      for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(TWO_PI * i / N);
      VENTANAS.set(N, w);
    }
    this.win = w; this.winN = N;
  }

  /* Arranca la voz sobre un buffer concreto */
  start(src, srcLen, srcStart, algo, p, speed, pitch, ev) {
    this.src = src; this.srcLen = srcLen; this.ult = ev && ev.ul ? srcLen - 1 : -1;
    this.srcPos = srcStart;
    this.algo = algo; this.p = p;
    this.dir = algo === 'vn' || algo === 'pc';
    this.rw = 0; this.rr = 0; this.pre = 0;
    for (let c = 0; c < this.nch; c++) { this.rb[c].fill(0); this.acc[c].fill(0); }
    this.svf.fill(0); this.decCnt.fill(1); this.decHold.fill(0);
    this.fPitch = -1;   // fuerza a reconstruir el banco anti-alias
    this.done = false;

    if (algo === 'gr') {
      this.N = p.grain | 0; this.hop = this.N >> 1;
    } else if (algo === 'pv') {
      this.N = 2048; this.hop = this.N >> 2;
      // ya reservados en el constructor: solo hay que dejarlos a cero
      for (let c = 0; c < this.nch; c++) { this.prevPhase[c].fill(0); this.sumPhase[c].fill(0); this.prevMag[c].fill(0); }
      this.transHold = 0;
      this.pvFirst = true;
    } else if (algo === 'pv2') {
      this.N = DUO_NL; this.hop = DUO_HOP;
      this.tr = ev && ev.tr && ev.tr.length ? ev.tr : null;
      this.duoPrep();
    } else if (this.dir) {
      this.N = DIR_BLOQUE; this.hop = DIR_BLOQUE;
    } else { /* s950 */
      this.N = p.cycle | 0; this.hop = this.N >> 1;
    }
    this.makeWin(this.N);
    this.accFill = 0;   // muestras válidas acumuladas en acc
    /* LECTURA DIRECTA (Percusivo, Vinilo): sin pre-roll, porque no hay
       solapamiento que llenar. El generador copia la fuente muestra a muestra
       en posiciones ENTERAS y el lector la remuestrea a su velocidad; la
       fracción del arranque va al lector (`rr`), así que a velocidad 1 y sin
       fracción sale la fuente tal cual, bit a bit. Empieza `DIR_PRE` muestras
       antes: es la historia que necesita el núcleo sinc en la primera muestra. */
    if (this.dir) {
      const i0 = Math.floor(srcStart);
      this.srcPos = i0 - DIR_PRE; this.rr = srcStart - i0 + DIR_PRE;
      /* La COLA del Percusivo (ver genDirecto): sólo si el trozo dura en la
         salida más de lo que mide en la fuente (`pt`). */
      this.o0 = ev && ev.o != null ? ev.o : i0;
      this.tl = ev && ev.tl > 0 ? ev.tl : 0;
      this.pcOn = algo === 'pc' && !!(ev && ev.pt) && this.tl > 16;
      if (this.pcOn) {
        this.lb = Math.max(4, Math.min(ev.lb | 0 || 0, this.tl >> 1));
        this.lx = Math.max(1, Math.min(ev.lx | 0 || 1, this.lb >> 1));
        this.la = this.tl - this.lb;
        this.cola = p && p.cola ? p.cola | 0 : 0;
      }
      return;
    }

    /* ==========================================================================
       Pre-roll
       El solapamiento-suma solo alcanza nivel pleno cuando hay N/hop ventanas
       superpuestas. Arrancando en frío, la primera salida lleva la contribución
       de UNA sola ventana: con el phase vocoder eso es w[i]²·2/3, un máximo de
       0,167, y hacen falta cuatro tramas —1536 muestras, unos 32 ms— para llegar
       a 1. En granular con grano de 8192 la rampa dura 4096 muestras, 85 ms. El
       planificador solo prevé 4 ms de fundido entre repeticiones, así que cada
       vuelta del bucle tenía un hueco de nivel audible.
       La cura es retroceder en la fuente y generar las ventanas que faltan sin
       emitirlas: cuando empieza a salir audio, el solapamiento ya está lleno.
       ========================================================================== */
    const stretch = (speed || 1) / (pitch || 1);
    /* (6w, 6-dic-2026) El pre-roll ya con el tono del evento: los formantes
       del PV y del Duo lo leen de `curPitch`, y hasta ahora valía el del
       evento anterior de esta voz (una voz del pool reutilizada) o nada (una
       voz nueva, sin formantes). Qué voz tocaba dependía del tamaño del
       bloque: a 96 kHz con 1024, el PV con formantes salía distinto. */
    this.curPitch = pitch || 1;
    this.preRoll(srcStart, stretch);
  }

  /* Rellena el solapamiento antes de la primera muestra audible.
     Se retrocede en la fuente lo que consumirán las ventanas que faltan, se
     generan, y se tira el buffer circular: lo que interesaba era dejar el
     acumulador con el solapamiento completo. Al principio de un archivo las
     ventanas previas leen ceros, que es lo correcto —ahí no hay audio antes—,
     pero en una vuelta de bucle o en un clip con desplazamiento leen audio real
     y la entrada deja de tener rampa. */
  preRoll(srcStart, stretch) {
    const vueltas = Math.max(0, Math.round(this.N / this.hop) - 1);
    if (!vueltas) return;
    this.srcPos = srcStart - this.hop * stretch * vueltas;
    /* El Duo no lo hace aquí: son quince saltos con cuatro tramas largas,
       3 ms de golpe, más que un bloque de 64 entero. Lo hacen `adelantar`,
       unas etapas por bloque desde antes de que empiece el evento, o
       `render`, de una vez, si llega a sonar sin acabarlo. */
    if (this.algo === 'pv2') { this.pre = vueltas; this.st = stretch; return; }
    for (let k = 0; k < vueltas; k++) this.genBlock(stretch);
    this.rw = 0; this.rr = 0;
    for (let c = 0; c < this.nch; c++) this.rb[c].fill(0);
    this.done = false;
  }

  /* lectura interpolada del origen (con relleno a cero fuera de rango).
     Es el ÚNICO sitio por el que los tres algoritmos leen la fuente, y por eso
     es donde entra el disco: con `dfid`, las dos muestras salen de la página
     que la voz tiene en la mano —la misma cuenta, el mismo valor: lo que suena
     del disco es lo de memoria muestra a muestra— y, en la frontera entre dos
     páginas, de una en una. */
  rd(c, pos) {
    const i = Math.floor(pos);
    /* La última no tiene siguiente y sale a cero, salvo en un clip que acaba sin
       rampa (`ult`, un disco de DUSKing): en dos archivos pegados sería una
       muestra muda en la unión. */
    if (i < 0 || i >= this.srcLen - 1) return i >= 0 && i === this.ult ? (this.dfid ? this.rdUna(c, i) : this.src[c][i]) * (1 - pos + i) : 0;
    const f = pos - i;
    if (this.dfid) {
      let a, b;
      if (i >= this.pa && i + 1 < this.pe) { const s = c ? this.pR : this.pL, o = i - this.pa; a = s[o]; b = s[o + 1]; }
      else { a = this.rdUna(c, i); b = this.rdUna(c, i + 1); }
      return a * (1 - f) + b * f;
    }
    const s = this.src[c];
    return s[i] * (1 - f) + s[i + 1] * f;
  }
  /* Una muestra del disco. Si su página no ha llegado, cero, y la voz se
     apunta tarde (el procesador lo cuenta): el hilo de audio no puede esperar.
     La página que falta se recuerda durante el bloque para no buscarla en cada
     muestra. Que la caché eche una página que la voz tiene en la mano no
     importa: los datos siguen siendo los mismos. */
  rdUna(c, j) {
    if (j < this.pa || j >= this.pe) {
      const p = Math.floor(j / RMP_PAG);
      if (p === this.pNo && this.fNo === currentFrame) { this.tarde = true; return 0; }
      const g = RMP_PAGS.get(rmpClave(this.dfid, p));
      if (!g) { this.pNo = p; this.fNo = currentFrame; this.tarde = true; return 0; }
      g.uso = ++RMP_USO; g.f = currentFrame;
      this.pL = g.L; this.pR = g.R; this.pa = p * RMP_PAG; this.pe = this.pa + g.L.length;
    }
    return (c ? this.pR : this.pL)[j - this.pa];
  }

  /* ---- Granular: solapamiento-suma de granos con ventana Hann ---- */
  genGranular(stretch) {
    const N = this.N, hop = this.hop, w = this.win;
    for (let c = 0; c < this.nch; c++) {
      const a = this.acc[c];
      for (let i = 0; i < N; i++) a[i] += this.rd(c, this.srcPos + i) * w[i];
    }
    this.srcPos += hop * stretch;
    return hop;
  }

  /* ==========================================================================
     Phase Vocoder: STFT, propagación de fase, ISTFT
     Tres cosas además de la propagación básica:

     · BLOQUEO DE FASE (Laroche–Dolson, «identity phase locking»). Se localizan
       los picos del espectro —cada uno es un parcial— y los bins de su entorno
       heredan la fase del pico manteniendo su desfase de análisis, con lo que el
       parcial entero se mueve como un bloque.
       AVISO, medido en este motor: sobre material tonal estacionario y con
       vibrato no cambió nada (coherencia entre parciales 0,998 en los dos casos,
       estirando ×4), y sobre un ataque tonal EMPEORÓ la subida de 4,9 a 13,8 ms.
       Por eso viene desactivado. Se deja disponible porque es una técnica
       estándar y las pruebas son señales sintéticas: sobre material real puede
       comportarse de otro modo, y así se puede comparar.

     · REINICIO EN TRANSITORIOS. Se mide el flujo espectral —cuánta energía nueva
       aparece respecto a la trama anterior— y cuando dispara se reinicia la fase
       a la de análisis, con periodo refractario de una ventana para no
       reiniciar en las ocho tramas que tarda el ataque en entrar entera.
       Medido: 4,7 ms de subida frente a 4,9 ms sin él, o sea dentro del ruido de
       la medida. Desactivado por defecto por el mismo motivo que el anterior.

     · PRESERVACIÓN DE FORMANTES. La transposición se hace remuestreando la salida,
       lo que arrastra la envolvente espectral y produce el efecto ardilla. Con el
       espectro ya en la mano se separa la envolvente de la estructura fina, se
       pre-deforma la envolvente por el factor inverso y se vuelve a aplicar: tras
       el remuestreo aterriza donde estaba. Va por cantidad, de 0 a 1.
     ======================================================================== */
  genPV(stretch) {
    const N = this.N, hop = this.hop, w = this.win;
    const H = (N >> 1) + 1;
    const hopIn = hop * stretch;
    const p = this.p;
    const plock = p.plock !== 0;
    const ptrans = p.ptrans !== 0;
    const form = p.formant || 0;
    const pitch = this.curPitch || 1;
    const UMBRAL_TRANS = 0.30;

    for (let c = 0; c < this.nch; c++) {
      const re = this.re[c], im = this.im[c];
      for (let i = 0; i < N; i++) { re[i] = this.rd(c, this.srcPos + i) * w[i]; im[i] = 0; }
      fft(re, im, false);

      const mag = this.mag[c], phs = this.phs[c], pm = this.prevMag[c];
      const pp = this.prevPhase[c], sp = this.sumPhase[c], pico = this.picoDe[c];

      // ---- magnitud, fase y flujo espectral en una sola pasada ----
      let flujo = 0, total = 1e-12, magMax = 0;
      for (let k = 0; k < H; k++) {
        // hypot hace escalado anti-desbordamiento y es del orden de 10× más
        // lento; aquí los valores están acotados y sqrt es exacto y seguro.
        const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
        mag[k] = m; phs[k] = Math.atan2(im[k], re[k]);
        const d = m - pm[k]; if (d > 0) flujo += d;
        total += m; pm[k] = m;
        if (m > magMax) magMax = m;
      }
      /* El reinicio va atado al mismo conmutador: LIBRE debe ser exactamente el
         comportamiento clásico de propagación pura, sin bloqueo ni reinicio.
         Y hace falta periodo refractario: el ataque tarda N/hop tramas en entrar
         entero en la ventana de análisis, así que el flujo espectral se mantiene
         alto durante todas ellas. Reiniciando en cada una se rompe la
         continuidad de fase entre tramas solapadas y el ataque sale MÁS
         emborronado que sin tocar nada — medido: 12,1 ms de subida frente a
         2,6 ms. Con el bloqueo, se reinicia una sola vez por ataque. */
      let transitorio = false;
      if (this.transHold > 0) this.transHold--;
      else if (ptrans && !this.pvFirst && (flujo / total) > UMBRAL_TRANS) {
        transitorio = true;
        this.transHold = Math.ceil(N / hop);   // una ventana entera de guarda
      }

      // ---- preservación de formantes ----
      if (form > 0 && pitch !== 1) this.formantes(c, H, form, pitch);

      /* ---- picos y su región de influencia ----
         Solo se bloquea si la trama es TONAL. En material de banda ancha —un
         golpe, ruido— el espectro es casi plano y los «picos» que encuentra la
         prueba de máximo local son rizado: cambian de sitio en cada trama, la
         referencia de fase salta y el resultado sale peor que sin tocar nada.
         Medido: un clic estirado ×2 pasaba de 4,9 a 13,8 ms de subida.
         El cociente entre el pico máximo y la media se calcula sin logaritmos y
         descarta el ruido de banda ancha, que es lo que se le pide: ruido blanco
         puntúa 3,4 y un tono armónico 195. Lo que NO consigue es separar un tono
         sostenido de un golpe afinado —una voz con formantes puntúa 44,7 y un
         golpe de caja 44,5—, y el flujo espectral tampoco (0,094 frente a 0,129):
         se solapan. Por eso el bloqueo va a mano y viene quitado: ninguna
         estadística de una sola trama sabe cuál de los dos tiene delante. */
      const tonal = magMax * H / total > 12;
      if (plock && tonal && !transitorio) pvRegiones(mag, pico, H);

      // ---- propagación de fase ----
      for (let k = 0; k < H; k++) {
        const expect = TWO_PI * k * hopIn / N;
        const d = wrapPi(phs[k] - pp[k] - expect);
        pp[k] = phs[k];
        const trueFreq = (expect + d) / hopIn;
        if (this.pvFirst || transitorio) sp[k] = phs[k];      // reinicio: ataque intacto
        else if (!plock || !tonal) sp[k] += trueFreq * hop;
        else if (pico[k] === k) sp[k] += trueFreq * hop;      // el pico avanza
      }
      if (plock && tonal && !transitorio) {
        // los bins del entorno heredan la fase del pico conservando su desfase
        for (let k = 0; k < H; k++) {
          const pk = pico[k];
          if (pk >= 0 && pk !== k) sp[k] = sp[pk] + (phs[k] - phs[pk]);
        }
      }

      for (let k = 0; k < H; k++) {
        re[k] = mag[k] * Math.cos(sp[k]); im[k] = mag[k] * Math.sin(sp[k]);
        if (k > 0 && k < N >> 1) { re[N - k] = re[k]; im[N - k] = -im[k]; }
      }
      fft(re, im, true);
      const a = this.acc[c];
      for (let i = 0; i < N; i++) a[i] += re[i] * w[i] * (2 / 3);   // sum(w²) a N/4 = 1.5
    }
    this.pvFirst = false;
    this.srcPos += hopIn;
    return hop;
  }

  /* Envolvente espectral por media móvil y re-aplicación pre-deformada.
     La media móvil sobre ±ANCHO bins deja pasar la forma general del espectro
     (los formantes) y promedia la estructura fina (los parciales). */
  formantes(c, H, cantidad, pitch) {
    const mag = this.mag[c], env = this.env[c], nue = this.envN[c];
    pvEnvolvente(mag, env, H, 12);
    pvDeformar(mag, env, nue, H, cantidad, pitch);
  }

  /* ---- S950: SOLA por ciclo fijo o con búsqueda por correlación ---- */
  genS950(stretch) {
    const N = this.N, hop = this.hop, w = this.win;
    let pos = this.srcPos;

    if (this.p.xcorr) {
      // SOLA: busca el desplazamiento que mejor casa con la cola ya acumulada.
      // Si el acumulador aún está vacío no hay nada con lo que correlar: d = 0.
      const a0 = this.acc[0];
      const L = Math.min(hop, 256);
      let energy = 0;
      for (let i = 0; i < L; i += 4) energy += a0[i] * a0[i];
      if (energy > 1e-9) {
        const search = Math.min(N >> 2, 256);
        let best = 0, bestScore = -1e30;
        for (let d = -search; d <= search; d += 8) {
          if (pos + d < 0) continue;
          let s = 0, e = 1e-9;
          for (let i = 0; i < L; i += 4) {
            const x = this.rd(0, pos + d + i);
            s += a0[i] * x; e += x * x;
          }
          const sc = s / Math.sqrt(e);
          if (sc > bestScore) { bestScore = sc; best = d; }
        }
        pos += best;
      }
    }

    for (let c = 0; c < this.nch; c++) {
      const a = this.acc[c];
      for (let i = 0; i < N; i++) a[i] += this.rd(c, pos + i) * w[i];
    }
    this.srcPos += hop * stretch;
    return hop;
  }

  /* Una muestra ENTERA de la fuente (lectura directa): sin interpolar. */
  rdI(c, i) {
    if (i < 0 || i >= this.srcLen) return 0;
    if (this.dfid) {
      if (i >= this.pa && i < this.pe) return (c ? this.pR : this.pL)[i - this.pa];
      return this.rdUna(c, i);
    }
    return this.src[c][i];
  }

  /* ==========================================================================
     LECTURA DIRECTA · Percusivo y Vinilo
     Copia la fuente tal cual, de entero en entero; la velocidad la pone el
     lector (`render`), que con `dir` lee el búfer a la velocidad del evento
     con el núcleo sinc de la casa también al frenar.
     VINILO: el evento lee a la velocidad que pide el tempo, así que el tono
     sube y baja con él, como al cambiar las revoluciones de un plato.
     PERCUSIVO: cada evento es un TROZO, de un golpe al siguiente, y suena a
     su velocidad (la de la fuente, por la transposición): el golpe no se
     toca. Si el trozo dura en la salida más de lo que mide en la fuente, el
     hueco que queda lo llena la COLA, con lo último del trozo (`lb` muestras
     desde `la`):
       0 CALLAR       — el trozo se apaga en `lx` muestras antes de su final;
       1 ADELANTE     — lo último del trozo se repite, con un fundido de `lx`
                        entre el final de cada vuelta y lo que va delante;
       2 VAIVÉN       — lo último del trozo hacia delante y hacia atrás.
     El fundido con el principio de la vuelta se hace con lo que hay JUSTO
     DELANTE de la vuelta, no con lo que viene detrás del trozo: detrás está
     el golpe siguiente.
     ======================================================================== */
  genDirecto() {
    const n = this.hop, p0 = this.srcPos;
    for (let c = 0; c < this.nch; c++) {
      const a = this.acc[c];
      if (!this.pcOn) { for (let i = 0; i < n; i++) a[i] = this.rdI(c, p0 + i); continue; }
      const o0 = this.o0, tl = this.tl, la = this.la, lb = this.lb, lx = this.lx, modo = this.cola;
      for (let i = 0; i < n; i++) {
        const p = p0 + i, u = p - o0;
        let v;
        if (u < la) v = this.rdI(c, p);
        else if (modo === 1) {
          const m = (u - la) % lb, k = o0 + la + m;
          if (m >= lb - lx) {
            const w = (m - (lb - lx)) / lx;
            v = this.rdI(c, k) * Math.cos(Math.PI * 0.5 * w) + this.rdI(c, k - lb) * Math.sin(Math.PI * 0.5 * w);
          } else v = this.rdI(c, k);
        } else if (modo === 2) {
          const ph = (u - la) % (2 * lb);
          v = this.rdI(c, o0 + la + (ph < lb ? ph : 2 * lb - 1 - ph));
        } else {
          if (u >= tl) v = 0;
          else if (u >= tl - lx) v = this.rdI(c, p) * Math.cos(Math.PI * 0.5 * (u - (tl - lx)) / lx);
          else v = this.rdI(c, p);
        }
        a[i] = v;
      }
    }
    this.srcPos += n;
    return n;
  }

  /* ==========================================================================
     PHASE VOCODER DUO · dos resoluciones
     Un phase vocoder de una sola FFT tiene que elegir: con una ventana larga
     los graves salen limpios y los golpes se emborronan; con una corta, al
     revés. El Duo corre DOS a la vez sobre la misma fuente, centrados en el
     mismo instante:
       · LARGO, FFT de 4096 y salto de 1024 — se queda con lo de debajo del
         cruce, con el bloqueo de fase del clip (Fase);
       · CORTO, FFT de 1024 y salto de 256 — se queda con lo de encima.
     El cruce va de 200 a 800 Hz en coseno (`duoMascara`):
     las dos máscaras suman 1, y con el estiramiento a 1 lo que sale es lo que
     entra. El largo corre una trama de cada cuatro (`cnt`), y las dos
     ventanas se colocan con el MISMO centro: la corta, 1536 muestras adentro.

     EL GOLPE EN SU SITIO. Al estirar, cada trama copia su trozo de fuente a
     un sitio de la salida que se aleja del de la fuente: un golpe que cae en
     varias tramas sale en varios sitios —delante de donde toca, hasta una
     ventana por el estiramiento— y suena adelantado y emborronado. Reiniciar
     la fase no lo arregla: lo que está mal es DÓNDE se copia. Así que la banda
     corta y la larga llevan cada una su posición en la fuente (`dS`, `dL`:
     lo que se apartan de la de todos): cuando un golpe entra en su ventana,
     saltan lo justo para que la trama lo copie donde lo pone el mapa, y
     mientras el golpe siga dentro avanzan sin estirar —todas las tramas lo
     copian al mismo sitio—; al salir, vuelven poco a poco a la posición de
     todos. En el salto se reinicia la fase de la banda. Los golpes son los del
     Percusivo (`pcGolpes`), que llegan con el evento (`tr`). Sin golpes —un
     audio del disco que aún no se ha leído— no se fija nada: reiniciar por
     flujo espectral, como el Phase Vocoder con REINICIO, salta también en
     un grave que bate y lo ensucia (medido: dos graves a 55 y 69 Hz estirados
     ×1,2 salen 13,7 dB por debajo del ruido sin reiniciar y 0,8 por encima
     reiniciando por flujo).
     Medido, un render con el Duo tarda vez y media lo que con el Phase
     Vocoder (8 s estéreo: 1,26 s contra 0,88).
     ======================================================================== */
  duoPrep() {
    if (!this.d2) {
      const banda = N => {
        const H = (N >> 1) + 1, B = { N, H, re: [], im: [], pp: [], sp: [], mag: [], phs: [], pico: [], env: [], envN: [] };
        for (let c = 0; c < this.nch; c++) {
          B.re.push(new Float32Array(N)); B.im.push(new Float32Array(N));
          /* las fases acumuladas en doble y envueltas: en simple, a los pocos
             segundos la fase de un bin agudo pasa de 10⁵ y pierde las
             centésimas de radián que distinguen un tono limpio de uno sucio */
          B.pp.push(new Float64Array(H)); B.sp.push(new Float64Array(H));
          for (const k of ['mag', 'phs', 'env', 'envN']) B[k].push(new Float32Array(H));
          B.pico.push(new Int16Array(H));
        }
        return B;
      };
      this.d2 = { L: banda(DUO_NL), S: banda(DUO_NS) };
    }
    const D = this.d2;
    for (const B of [D.L, D.S]) for (let c = 0; c < this.nch; c++) { B.pp[c].fill(0); B.sp[c].fill(0); }
    D.cnt = 0; D.firstL = true; D.firstS = true; D.etapa = 0; D.tonalL = false;
    D.dS = 0; D.ti = 0; D.fija = -1; D.dL = 0; D.tiL = 0; D.fijaL = -1;
  }
  /* POR ETAPAS (8-dic-2026). Un salto del Duo con trama larga eran dos FFT
     de 4096 por canal de golpe —0,6 ms— cada 1024 muestras, y el pre-roll
     quince saltos —3,3 ms— al empezar cada evento: con un bloque de 64
     (1,33 ms a 48 kHz) no cabía y la pista cortaba; con 128, sí. Ahora un
     salto se hace en etapas: la 0, la posición y la banda corta entera; si
     toca la larga, una etapa por canal para su análisis y otra para su
     síntesis. `duoPaso` hace UNA y dice si el salto ha terminado; el búfer
     circular ya separa lo que se calcula de lo que suena, así que `adelantar`
     va unas etapas por bloque por delante del lector y lo que sale es lo mismo,
     bit a bit, con cualquier bloque. */
  duoPaso(stretch) {
    const D = this.d2, nch = this.nch;
    if (D.etapa === 0) {
      D.st = stretch;
      this.duoCorta(stretch);
      if (D.cnt % DUO_RAZON !== 0) return this.duoFin();
      this.duoPosL(stretch);
      D.tonalL = false; D.etapa = 1;
      return false;
    }
    const e = D.etapa - 1;
    if (e < nch) {
      if (this.duoAna(D.L, e, D.dL)) D.tonalL = true;
    } else {
      const c = e - nch, primero = D.firstL;
      const transitorio = D.saltoL && !primero;
      const bloquea = this.p.plock !== 0 && D.tonalL && !transitorio;
      this.duoSin(D.L, c, D.hopInL, this.hop * DUO_RAZON, true, primero, transitorio, bloquea);
      if (c === nch - 1) { D.firstL = false; return this.duoFin(); }
    }
    D.etapa++;
    return false;
  }
  duoFin() {
    const D = this.d2;
    D.cnt++; D.etapa = 0;
    this.srcPos += this.hop * D.st;
    return true;
  }
  /* ---- la posición de la banda corta, y la banda corta ---- */
  duoCorta(stretch) {
    const D = this.d2, hop = this.hop;
    const nS = this.srcPos + DUO_OFF, NS = DUO_NS, tr = this.tr;
    let dS0 = D.dS, salto = false;
    if (tr) {
      while (D.ti < tr.length && tr[D.ti] < nS + D.dS && tr[D.ti] !== D.fija) D.ti++;
      if (D.fija >= 0 && D.fija < nS + D.dS) { D.fija = -1; D.ti++; }      // el golpe ya ha salido de la ventana
      if (D.fija < 0 && D.ti < tr.length && tr[D.ti] < nS + D.dS + NS) {
        /* entra un golpe: que la trama lo copie donde lo pone el mapa */
        const ts = tr[D.ti];
        /* la trama copia la muestra i de su ventana a la acc DUO_OFF + i, o
           sea ts a la acc ts − srcPos − dS; el mapa la quiere en
           (ts − srcPos)/stretch */
        D.dS = (ts - this.srcPos) * (1 - 1 / stretch);
        D.fija = ts; salto = true;
      }
    }
    let hopInS;
    if (D.fija >= 0) {
      /* con el golpe dentro, sin estirar */
      hopInS = salto ? hop * stretch + (D.dS - dS0) : hop;
      if (!salto) D.dS += hop - hop * stretch;
    } else {
      /* fuera, de vuelta a la posición de todos (un cuarto de lo que falta) */
      const v = -D.dS * 0.25;
      D.dS += v; hopInS = hop * stretch + v;
    }
    this.duoBanda(D.S, DUO_OFF + D.dS, hopInS, hop, false, salto);
  }
  /* ---- la posición de la banda larga, lo mismo con su ventana de 4096 ---- */
  duoPosL(stretch) {
    const D = this.d2, tr = this.tr;
    const h4 = this.hop * DUO_RAZON, NL = DUO_NL, dL0 = D.dL;
    let saltoL = false;
    if (tr) {
      while (D.tiL < tr.length && tr[D.tiL] < this.srcPos + D.dL && tr[D.tiL] !== D.fijaL) D.tiL++;
      if (D.fijaL >= 0 && D.fijaL < this.srcPos + D.dL) { D.fijaL = -1; D.tiL++; }
      if (D.fijaL < 0 && D.tiL < tr.length && tr[D.tiL] < this.srcPos + D.dL + NL) {
        D.dL = (tr[D.tiL] - this.srcPos) * (1 - 1 / stretch);
        D.fijaL = tr[D.tiL]; saltoL = true;
      }
    }
    let hopInL;
    if (D.fijaL >= 0) { hopInL = saltoL ? h4 * stretch + (D.dL - dL0) : h4; if (!saltoL) D.dL += h4 - h4 * stretch; }
    else { const v = -D.dL * 0.25; D.dL += v; hopInL = h4 * stretch + v; }
    D.hopInL = hopInL; D.saltoL = saltoL;
  }
  /* Una banda entera, de una vez (la corta). */
  duoBanda(B, off, hopIn, hopOut, largo, salto) {
    const D = this.d2;
    const primero = largo ? D.firstL : D.firstS;
    let tonal = false;
    for (let c = 0; c < this.nch; c++) if (this.duoAna(B, c, off)) tonal = true;
    /* el reinicio de fase, en el salto a un golpe */
    const transitorio = salto && !primero;
    const bloquea = largo && this.p.plock !== 0 && tonal && !transitorio;
    for (let c = 0; c < this.nch; c++) this.duoSin(B, c, hopIn, hopOut, largo, primero, transitorio, bloquea);
    if (largo) D.firstL = false; else D.firstS = false;
  }
  /* El análisis de un canal: dice si es tonal. */
  duoAna(B, c, off) {
    const N = B.N, H = B.H, w = hannDe(N);
    const re = B.re[c], im = B.im[c], mag = B.mag[c], phs = B.phs[c];
    const base = this.srcPos + off;
    for (let i = 0; i < N; i++) { re[i] = this.rd(c, base + i) * w[i]; im[i] = 0; }
    fft(re, im, false);
    let tot = 1e-12, mx = 0;
    for (let k = 0; k < H; k++) {
      const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      mag[k] = m; phs[k] = Math.atan2(im[k], re[k]);
      tot += m;
      if (m > mx) mx = m;
    }
    return mx * H / tot > 12;
  }
  /* La síntesis de un canal, sumada a la salida. */
  duoSin(B, c, hopIn, hopOut, largo, primero, transitorio, bloquea) {
    const N = B.N, H = B.H, w = hannDe(N), mk = duoMascara(N, largo);
    const p = this.p, form = p.formant || 0, pitch = this.curPitch || 1;
    const sal = largo ? 0 : DUO_OFF;           // dónde cae la trama en la salida
    const re = B.re[c], im = B.im[c], mag = B.mag[c], phs = B.phs[c];
    const pp = B.pp[c], sp = B.sp[c], pico = B.pico[c];
    if (form > 0 && pitch !== 1) {
      pvEnvolvente(mag, B.env[c], H, Math.round(12 * N / 2048));
      pvDeformar(mag, B.env[c], B.envN[c], H, form, pitch);
    }
    if (bloquea) pvRegiones(mag, pico, H);
    for (let k = 0; k < H; k++) {
      const expect = TWO_PI * k * hopIn / N;
      const d = wrapPi(phs[k] - pp[k] - expect);
      pp[k] = phs[k];
      const tf = (expect + d) / hopIn;
      if (primero || transitorio) sp[k] = phs[k];
      else if (!bloquea || pico[k] === k) sp[k] = wrapPi(sp[k] + tf * hopOut);
    }
    if (bloquea) for (let k = 0; k < H; k++) { const pk = pico[k]; if (pk >= 0 && pk !== k) sp[k] = sp[pk] + (phs[k] - phs[pk]); }
    for (let k = 0; k < H; k++) {
      const m = mag[k] * mk[k];
      re[k] = m * Math.cos(sp[k]); im[k] = m * Math.sin(sp[k]);
      if (k > 0 && k < N >> 1) { re[N - k] = re[k]; im[N - k] = -im[k]; }
    }
    fft(re, im, true);
    const a = this.acc[c];
    for (let i = 0; i < N; i++) a[sal + i] += re[i] * w[i] * (2 / 3);
  }
  /* Lo que el Duo adelanta en cada bloque, suene o no todavía la voz: el
     pre-roll (dos etapas por cada 64 muestras) y, después, hasta tener
     `DUO_LEAD` muestras listas por delante del lector (una etapa por cada 64;
     hacen falta media). Antes de sonar, también dos. */
  adelantar(n) {
    if (this.algo !== 'pv2' || !this.d2) return;
    const u = Math.max(1, Math.ceil(n / 64));
    let k = this.pre > 0 || this.rr === 0 ? 2 * u : u;
    while (k-- > 0) {
      if (this.pre > 0) { this.duoPre(); continue; }
      if (this.rw - this.rr >= DUO_LEAD) break;
      if (this.duoPaso(this.st)) this.volcar(this.hop);
    }
  }
  /* Una etapa del pre-roll; al acabar, lo que hace `preRoll` con los demás. */
  duoPre() {
    if (!this.duoPaso(this.st)) return;
    this.volcar(this.hop);
    if (--this.pre > 0) return;
    this.rw = 0; this.rr = 0;
    for (let c = 0; c < this.nch; c++) this.rb[c].fill(0);
    this.done = false;
  }

  /* Colorea la salida con el carácter del S950: diezmado + 12 bits + filtro */
  s950Color(c, x) {
    const p = this.p;
    // diezmado sample&hold hacia la frecuencia del sampler (contador por canal)
    this.decCnt[c] += p.decStep;
    if (this.decCnt[c] >= 1) { this.decCnt[c] -= 1; this.decHold[c] = x; }
    let y = this.decHold[c];
    // cuantización a 12 bits
    const q = p.bits > 0 ? (1 << (p.bits - 1)) - 1 : 0;
    if (q > 0) y = Math.round(Math.max(-1, Math.min(1, y)) * q) / q;
    // paso bajo resonante de 2 polos, topología TPT (estable a cualquier corte)
    const lo = c * 2;
    let ic1 = this.svf[lo], ic2 = this.svf[lo + 1];
    const v3 = y - ic2;
    const v1 = p.a1 * ic1 + p.a2 * v3;
    const v2 = ic2 + p.a2 * ic1 + p.a3 * v3;
    this.svf[lo] = 2 * v1 - ic1; this.svf[lo + 1] = 2 * v2 - ic2;
    return v2;
  }

  /* ==========================================================================
     Interpolador anti-alias para la transposición
     render() leía el buffer circular con rr += pitch e interpolación lineal, sin
     ningún filtro. Con pitch > 1 eso es un diezmado puro: a +12 semitonos todo
     lo que hay por encima de sr/4 se pliega dentro de la banda, y la interfaz
     llega a +24. Aquí se construye un banco polifásico de sinc enventanado cuyo
     corte baja con la transposición (fc = 0.5/pitch), que es exactamente el
     filtro de remuestreo que faltaba. Se calcula UNA vez por valor de pitch, no
     por muestra, y con pitch ≤ 1 no se usa: subir la frecuencia de muestreo no
     pliega nada y la interpolación lineal basta.
     ======================================================================== */
  prepFiltro(pitch) {
    if (this.fPitch === pitch) return;
    this.fPitch = pitch;
    /* Con LECTURA DIRECTA (Vinilo, Percusivo) el lector es el único que cambia
       la velocidad, y también al frenar se lee con el núcleo sinc: la lineal
       apaga los agudos y deja imágenes. A velocidad exacta 1, sin filtro: la
       lineal sin fracción es la fuente tal cual. */
    const dirF = this.dir && Math.abs(pitch - 1) > 1e-9;
    if (!(pitch > 1.0001) && !dirF) { this.fTaps = 0; this.fHalf = 0; return; }
    const kp = Math.max(1, pitch);
    const half = Math.min(32, Math.ceil(12 * kp));  // semianchura en muestras
    const taps = half * 2, P = 64;
    const clave = taps + ':' + pitch.toFixed(4);
    let t = SINCS.get(clave);
    if (!t) {
      t = new Float32Array(P * taps);
      // 0.47 en vez de 0.5: dejar el corte exactamente en el punto de plegado
      // mete la zona crítica dentro de la banda de transición del núcleo. Con
      // este margen y 12 coeficientes por unidad de pitch, el rechazo pasa de
      // −39 a −79 dB sin que se note pérdida de brillo.
      const fc = 0.47 / kp;
      for (let p = 0; p < P; p++) {
        const frac = p / P;
        let suma = 0;
        for (let j = 0; j < taps; j++) {
          const x = (j - half + 1) - frac;
          const a = 2 * fc * x;
          const sinc = Math.abs(a) < 1e-9 ? 1 : Math.sin(Math.PI * a) / (Math.PI * a);
          const u = (j + 0.5) / taps;
          const wn = 0.42 - 0.5 * Math.cos(TWO_PI * u) + 0.08 * Math.cos(2 * TWO_PI * u);
          const v = sinc * wn;
          t[p * taps + j] = v; suma += v;
        }
        // normalizado a ganancia 1 en continua, para no cambiar el nivel
        const inv = 1 / (suma || 1);
        for (let j = 0; j < taps; j++) t[p * taps + j] *= inv;
      }
      if (SINCS.size > 24) SINCS.clear();
      SINCS.set(clave, t);
    }
    this.fTab = t; this.fTaps = taps; this.fHalf = half; this.fP = P;
  }

  /* Genera un bloque y lo empuja al buffer circular */
  genBlock(stretch) {
    let n;
    if (this.algo === 'gr') n = this.genGranular(stretch);
    else if (this.algo === 'pv') n = this.genPV(stretch);
    else if (this.algo === 'pv2') { while (!this.duoPaso(stretch)); n = this.hop; }
    else if (this.dir) n = this.genDirecto();
    else n = this.genS950(stretch);
    this.volcar(n);
  }
  /* Lo generado, del acumulador al búfer circular. */
  volcar(n) {
    const color = this.algo === 's950';
    for (let c = 0; c < this.nch; c++) {
      const a = this.acc[c], rb = this.rb[c];
      for (let i = 0; i < n; i++) {
        let v = a[i];
        if (color) v = this.s950Color(c, v);
        rb[(this.rw + i) & RM] = v;
      }
      a.copyWithin(0, n);
      a.fill(0, a.length - n);
    }
    this.rw += n;
    if (this.srcPos > this.srcLen + this.N) this.done = true;
  }

  /* Rellena n frames de salida aplicando el desplazamiento de tono */
  render(out, n, speed, pitch) {
    if (this.dir) pitch = speed;      // lectura directa: lee a la velocidad del evento
    const stretch = speed / pitch;
    this.curPitch = pitch;      // el PV lo necesita para la preservación de formantes
    while (this.pre > 0) this.duoPre();
    this.prepFiltro(pitch);
    const taps = this.fTaps, half = this.fHalf, tab = this.fTab, PP = this.fP;
    // con filtro hace falta margen por delante: el núcleo mira `half` muestras
    // más allá del punto de lectura
    const margen = taps ? half + 4 : 4;
    for (let i = 0; i < n; i++) {
      let guard = 0;
      while (this.rw - this.rr < margen && guard++ < 64) this.genBlock(stretch);
      const idx = Math.floor(this.rr), f = this.rr - idx;
      if (taps) {
        let p = (f * PP) | 0; if (p >= PP) p = PP - 1;
        const base = p * taps, ini = idx - half + 1;
        for (let c = 0; c < out.length; c++) {
          const rb = this.rb[Math.min(c, this.nch - 1)];
          let acc = 0;
          for (let j = 0; j < taps; j++) acc += rb[(ini + j) & RM] * tab[base + j];
          out[c][i] = acc;
        }
      } else {
        for (let c = 0; c < out.length; c++) {
          const rb = this.rb[Math.min(c, this.nch - 1)];
          out[c][i] = rb[idx & RM] * (1 - f) + rb[(idx + 1) & RM] * f;
        }
      }
      this.rr += pitch;
    }
    if (this.rr > 4e7) { const k = Math.floor(this.rr / RB) * RB; this.rr -= k; this.rw -= k; }
  }
}

/* ---------- Procesador de pista ----------
   Hasta OCHO voces a la vez. Eran dos, «para que dos clips puedan solaparse»,
   y dos no bastan en cuanto un clip se parte en varios eventos —un tramo por
   marcador de warp, un paso por el groove, una vuelta por el bucle—: en la
   junta de dos tramos el que acaba sigue contando hasta el final de su bloque,
   así que con un fundido cruzado sonando el tramo siguiente no encontraba voz,
   entraba tarde y sin su fundido —un bache— y, si su hueco pasaba entero
   esperando, no sonaba nunca. Con TRES clips solapados el tercero callaba
   hasta que el primero terminaba. Ocho cubren tres clips solapados con groove
   y sobran; una voz que no suena no cuesta más que su memoria, y se crea la
   primera vez que hace falta y se recicla después. */
const MAXV = 8;
/* Lectura directa (Percusivo, Vinilo) y Phase Vocoder Duo, ver la voz. */
const DIR_BLOQUE = 256, DIR_PRE = 40;
const DUO_NL = 4096, DUO_NS = 1024, DUO_HOP = 256, DUO_RAZON = 4, DUO_OFF = (DUO_NL - DUO_NS) >> 1;
/* El Duo por etapas: lo que va por delante del lector (`DUO_LEAD`) y cuánto
   antes de su hora se arranca la voz de un evento (`DUO_ANTES`), para que
   el pre-roll se reparta en los bloques de antes (ver `Voice.duoPaso`). */
const DUO_LEAD = 2048, DUO_ANTES = 4096;
function hannDe(N) {
  let w = VENTANAS.get(N);
  if (!w) {
    w = new Float32Array(N);
    for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(TWO_PI * i / N);
    VENTANAS.set(N, w);
  }
  return w;
}
/* El cruce del Duo: 1 en el largo por debajo de 200 Hz, 0 por encima de 800,
   en coseno sobre la frecuencia en medio; el corto, lo que falta hasta 1.
   En hercios y no en octavas: cada banda emborrona su máscara con lo que mide
   su ventana, y con el coseno sobre log2(f) el codo de 200 Hz es tan cerrado
   que la suma de las dos se aparta 0,12 dB del 1; así, 0,04 (calculado con
   las dos ventanas). */
const DUO_MASCARAS = new Map();
function duoMascara(N, largo) {
  const clave = N + (largo ? 'L' : 'S');
  let m = DUO_MASCARAS.get(clave);
  if (!m) {
    const H = (N >> 1) + 1;
    m = new Float32Array(H);
    for (let k = 0; k < H; k++) {
      const f = k * sampleRate / N;
      const x = f <= 200 ? 0 : f >= 800 ? 1 : (f - 200) / 600;
      const wl = 0.5 + 0.5 * Math.cos(Math.PI * x);
      m[k] = largo ? wl : 1 - wl;
    }
    DUO_MASCARAS.set(clave, m);
  }
  return m;
}

class WarpProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufs = new Map();
    this.queue = [];
    this.active = [];
    this.pool = [];
    /* Los búferes de trabajo de `render()`, del bloque más grande que puede
       pedir un `process()` (5-dic-2026, fase 6 del Mac): medían 256 y con
       bloques de 512 o 1024 todo clip sonaba NaN desde la muestra 256 de
       cada bloque —`render()` no mira la longitud—. Lo encontró
       `probar_cuanto` en cuanto tuvo recetas del reproductor. */
    this.tmp = [new Float32Array(BLOQUE_MAX), new Float32Array(BLOQUE_MAX)];
    /* Del disco (CLIPS DEL DISCO): cuántas fuentes del disco tiene, lo que ha
       llegado tarde a sus voces y lo último que se dijo de eso, y la
       preparación del render que espera. */
    this.nDisco = 0; this.tardeN = 0; this.tardeEnv = 0; this.estN = 0; this.espera = null;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.t === 'buf') {
        /* Una fuente del disco llega SIN canales, con su `fid`, y sus páginas
           fijas. Si el mismo id cambia de fuente —pasa a memoria porque lo
           pide un instrumento—, lo que suena sigue: la voz lee desde donde
           iba de lo nuevo, que tiene la misma frecuencia. */
        const ant = this.bufs.get(m.id);
        const nu = m.fid ? { ch: null, fid: m.fid, nch: m.nch, len: m.len, sr: m.sr }
          : { ch: m.ch.map(b => new Float32Array(b)), len: m.len, sr: m.sr };
        /* De memoria al disco (CLIPS DEL DISCO · la zona de trabajo): las voces
           que suenan siguen con sus canales de memoria, que no se tocan aquí,
           y los eventos que empiecen en los segundos siguientes también
           (`puente`): sus páginas aún no han llegado. */
        if (nu.fid && ant && ant.ch && ant.len === nu.len && ant.sr === nu.sr) {
          nu.puente = ant.ch; nu.puenteHasta = currentFrame + Math.round((m.puente == null ? 2 : m.puente) * sampleRate);
        }
        this.bufs.set(m.id, nu);
        if (nu.fid) { RMP_VIVAS.add(nu.fid); if (m.fijas) rmpFijas(nu.fid, m.fijas); }
        this.nDisco += (nu.fid ? 1 : 0) - (ant && ant.fid ? 1 : 0);
        if (ant && ant.fid && ant.fid !== nu.fid) {
          for (let k = 0; k < this.active.length; k++) {
            const v = this.active[k].v;
            if (v.dfid !== ant.fid) continue;
            if (nu.fid) { v.dfid = nu.fid; v.pa = v.pe = 0; }
            else { v.src = nu.ch; v.dfid = 0; }
          }
          rmpOlvidar(ant.fid);
        }
      } else if (m.t === 'bufDel' || m.t === 'drop') {
        /* El hilo principal ha liberado una muestra: aquí vive una copia
           propia de sus canales, así que hay que soltarla también o el audio
           sigue ocupando memoria en cada nodo de warp del proyecto. Una del
           disco suelta además sus páginas. */
        const ant = this.bufs.get(m.id);
        this.bufs.delete(m.id);
        if (ant && ant.fid) { this.nDisco--; rmpOlvidar(ant.fid); }
        else if (m.fid) rmpOlvidar(m.fid);      // lo que se fijó por otro nodo
      } else if (m.t === 'lector') rmpPuerto(m.port);
      else if (m.t === 'fijas') { RMP_VIVAS.add(m.fid); rmpFijas(m.fid, m.l || []); }
      else if (m.t === 'sanar') rmpSanar(m.fid);
      else if (m.t === 'prep') this.prep(m);
      else if (m.t === 'tope') { RMP_TOPE = Math.max(1, m.n | 0); if (RMP_LIBRES > RMP_TOPE) rmpPodar(); }
      else if (m.t === 'ev' || m.t === 'evs') {
        /* Inserción ordenada por búsqueda binaria. Antes era push + sort
           completo en cada mensaje, dentro de onmessage y por tanto en el hilo
           de audio: como el planificador encola el clip entero de golpe, un
           compás en bucle sobre cinco minutos disparaba unas 300 ordenaciones
           consecutivas de un array que no paraba de crecer.
           Los eventos llegan AGRUPADOS en un solo mensaje: en un render offline
           startRendering() puede terminar antes de que el hilo de audio drene la
           cola de mensajes, así que un clip troceado en varios eventos perdía
           todos menos el primero y la exportación salía incompleta. */
        const q = this.queue, lista = m.t === 'evs' ? m.e : [m.e];
        for (let n2 = 0; n2 < lista.length; n2++) {
          const ev = lista[n2];
          let lo = 0, hi = q.length;
          while (lo < hi) { const mid = (lo + hi) >> 1; if (q[mid].s <= ev.s) lo = mid + 1; else hi = mid; }
          q.splice(lo, 0, ev);
        }
      } else if (m.t === 'clear') {
        this.queue.length = 0;
        this.active.forEach(a => a.v.busy = false);
        this.active.length = 0;
      } else if (m.t === 'quitar') {
        /* Retirada quirúrgica de UN clip. 'clear' sirve para el cambio de tempo,
           donde todo lo encolado ha dejado de valer, pero corta también las voces
           que están sonando: usarlo para una edición produciría un hueco en toda
           la pista. Aquí se descarta de la cola lo que aún no ha empezado y a lo
           que ya suena se le adelanta el final, con lo que el fundido de salida
           que el propio evento ya lleva hace el resto. Sin DSP nuevo. */
        /* Con `en`, desde una trama del FUTURO —el Lanzador corta en el
           punto de lanzamiento, que casi siempre está por llegar—: lo que
           empieza después se tira y lo que lo cruza acaba ahí, con su
           fundido. Sin `en`, desde ahora, como siempre. */
        const cid = m.cid;
        const f = Math.max(16, m.f | 0 || 256);
        const fin = m.en != null ? Math.max(currentFrame + f, m.en) : currentFrame + f;
        for (let i = this.queue.length - 1; i >= 0; i--) {
          const ev = this.queue[i];
          if (cid != null && ev.cid !== cid) continue;
          if (m.en == null || ev.s >= fin) this.queue.splice(i, 1);
          else if (ev.e > fin) { ev.e = fin; ev.fo = Math.max(1, Math.min(f, (fin - ev.s) >> 1)); }
        }
        for (let i = 0; i < this.active.length; i++) {
          const ev = this.active[i].ev;
          if (cid != null && ev.cid !== cid) continue;
          /* un Duo arrancado antes de su hora (`DUO_ANTES`), como si siguiera en la cola */
          if (ev.s >= currentFrame && (m.en == null || ev.s >= fin)) { ev.e = ev.s; continue; }
          if (ev.e > fin) { ev.e = fin; ev.fo = f; }
        }
      }
    };
  }

  /* ---- del disco (CLIPS DEL DISCO) ----
     Las páginas que leerá el evento `ev` entre las tramas de salida `a` y `z`:
     desde donde empieza —con lo que retrocede su arranque, `preRoll`, que lee
     hasta una ventana entera por detrás a su estiramiento— hasta lo que
     consume a su velocidad, con un cuarto de margen y una ventana más. Con
     `out`, se apuntan las claves (lo que una preparación espera). */
  discoEv(b, ev, a, z, out) {
    const ini = Math.max(a, ev.s), fin = Math.min(z, ev.e);
    if (fin < ini) return;
    const N = ev.a === 'pv' ? 2048 : ev.a === 'pv2' ? DUO_NL : ev.a === 'pc' || ev.a === 'vn' ? 512
      : ((ev.a === 's950' ? (ev.p && ev.p.cycle) : (ev.p && ev.p.grain)) | 0) || 2048;
    const sp = Math.abs(ev.sp || 1), st = Math.max(1, sp / Math.abs(ev.pi || 1));
    const x = ev.o + (ini - ev.s) * sp;
    rmpTramoFid(b.fid, b.len, x - N * st - 300, x + (fin - ini) * sp * 1.25 + N + 300, out);
  }
  /* Lo mismo para una voz que suena: desde donde va a leer (`srcPos`). */
  discoVoz(b, ev, v, a, z, out) {
    const fin = Math.min(z, ev.e);
    if (fin <= a) return;
    const x = v.srcPos;
    rmpTramoFid(b.fid, b.len, x - 300, x + (fin - a) * Math.abs(ev.sp || 1) * 1.25 + (v.N | 0) + 300, out);
  }
  /* En cada bloque: lo que leerán en el segundo siguiente las voces que
     suenan, y el primer segundo de cada evento que empiece en el segundo y
     medio siguiente —el planificador manda el clip entero de una vez, así que
     se sabe qué va a leer cada evento antes de que empiece—. */
  discoAdelante(f0) {
    const T = sampleRate * RMP_ADELANTE, z = f0 + sampleRate * 1.5;
    for (let i = 0; i < this.queue.length; i++) {
      const q = this.queue[i];
      if (q.s >= z) break;
      const b = this.bufs.get(q.b);
      if (b && b.fid) this.discoEv(b, q, f0, Math.max(f0, q.s) + T, null);
    }
    for (let k = 0; k < this.active.length; k++) {
      const { ev, v } = this.active[k];
      if (!v.dfid) continue;
      const b = this.bufs.get(ev.b);
      if (b && b.fid) this.discoVoz(b, ev, v, f0, f0 + T, null);
    }
    rmpEnviar();
  }
  /* PREPARAR (fuera de línea): lo que va a sonar hasta la trama `hasta` —las
     voces que suenan y los eventos de la cola—. Contesta `prepOk` cuando lo
     tiene todo, como Romplakt. */
  prep(m) {
    const out = [], ahora = currentFrame, hasta = m.hasta;
    for (let k = 0; k < this.active.length; k++) {
      const { ev, v } = this.active[k];
      const b = v.dfid ? this.bufs.get(ev.b) : null;
      if (b && b.fid) this.discoVoz(b, ev, v, ahora, hasta, out);
    }
    for (let i = 0; i < this.queue.length; i++) {
      const q = this.queue[i];
      if (q.s >= hasta) break;
      const b = this.bufs.get(q.b);
      if (b && b.fid) this.discoEv(b, q, ahora, hasta, out);
    }
    this.espera = { id: m.id, claves: out, i: 0 };
    RMP_ESPERAN.add(this);
    rmpEnviar();
    this.revisar();
  }
  revisar() {
    const e = this.espera;
    if (!e) return;
    while (e.i < e.claves.length && (RMP_PAGS.has(e.claves[e.i]) || RMP_MAL.has(e.claves[e.i]))) e.i++;
    if (e.i < e.claves.length) return;
    this.espera = null; RMP_ESPERAN.delete(this);
    this.port.postMessage({ t: 'prepOk', id: e.id, tarde: RMP_TARDE });
  }

  /* Una voz libre de esos canales; si no la hay, una nueva. El pool tiene
     tope —dos por cada voz que puede sonar, para mono y estéreo— y al llegar
     a él se sustituye una voz LIBRE de la otra anchura. Antes se reciclaba
     «la más antigua» sin mirar si estaba sonando: la voz robada seguía
     asignada a su evento y lo leía desde la posición del nuevo. */
  acquire(nch) {
    for (const v of this.pool) if (!v.busy && v.nch === nch) { v.busy = true; return v; }
    if (this.pool.length >= 2 * MAXV) {
      const i = this.pool.findIndex(x => !x.busy);
      if (i >= 0) this.pool.splice(i, 1);
    }
    const v = new Voice(nch); v.busy = true; this.pool.push(v); return v;
  }

  process(_, outputs) {
    const out = outputs[0];
    const n = out[0].length;
    const f0 = currentFrame, f1 = f0 + n;
    for (let c = 0; c < out.length; c++) out[c].fill(0);

    while (this.queue.length && this.queue[0].e <= f0) this.queue.shift();

    /* El Duo, hasta `DUO_ANTES` tramas antes: su pre-roll va por etapas. */
    while (this.active.length < MAXV && this.queue.length
      && (this.queue[0].s < f1 || (this.queue[0].a === 'pv2' && this.queue[0].s < f1 + DUO_ANTES))) {
      const ev = this.queue.shift();
      const b = this.bufs.get(ev.b);
      if (!b) continue;
      const nch = Math.min(2, b.ch ? b.ch.length : b.nch);
      const v = this.acquire(nch);
      const skip = Math.max(0, f0 - ev.s);
      /* Del disco: la voz lee de las páginas (ver `Voice.rd`); recién pasado
         de memoria al disco, de memoria todavía (`puente`). */
      if (b.puente && f0 >= b.puenteHasta) b.puente = null;
      const pu = b.fid && b.puente ? b.puente : null;
      v.dfid = pu ? 0 : (b.fid || 0); v.pa = v.pe = 0; v.pNo = -1;
      /* El consumo de fuente por trama de salida es `sp` —que ya lleva dentro
         el estiramiento y la conversión de frecuencia—, no `sp/pi`. Con el
         factor viejo, un evento que arrancaba tarde (el temporizador de 25 ms se
         retrasa, o las dos voces del pool estaban ocupadas) entraba desplazado
         en la fuente por 1/pitch en cuanto había transposición. */
      v.start(pu || b.ch, b.len, ev.o + skip * ev.sp, ev.a, ev.p, ev.sp, ev.pi, ev);
      this.active.push({ ev, v });
    }
    if (this.nDisco) this.discoAdelante(f0);

    for (let k = 0; k < this.active.length; k++) {
      const { ev, v } = this.active[k];
      const start = Math.max(f0, ev.s), end = Math.min(f1, ev.e);
      const len = end - start;
      if (len <= 0) { v.adelantar(n); continue; }
      const off = start - f0;
      // render() respeta `len` y nunca mira la longitud del array, así que se le
      // pasan los buffers enteros. Antes se creaban aquí un array literal y dos
      // vistas Float32Array por voz y por bloque: ~750 asignaciones por segundo
      // y pista, basura pura para el recolector en el hilo de tiempo real.
      const tmp = this.tmp;
      v.render(tmp, len, ev.sp, ev.pi);
      v.adelantar(len);
      if (v.tarde) { v.tarde = false; RMP_TARDE++; this.tardeN++; }
      const dur = ev.e - ev.s;
      /* DOS envolventes, y son de cosas distintas.
         La del EVENTO (`fi`/`fo`) es el anticlic de sus bordes: una junta
         entre tramos, la vuelta de un bucle, el punto donde se empezó a
         reproducir o donde se retiró el clip. Milisegundos.
         La del CLIP (`cs`/`ce`, `cfi`/`cfo`) son los fundidos que el usuario ve
         dibujados, y se cuentan desde el principio y el final del CLIP, no del
         evento. Hasta ahora eran una sola, la del evento: un clip partido en
         tramos repetía su fundido en cada tramo, recortado a la mitad del
         tramo; empezar a reproducir a mitad de un fundido cruzado dejaba el
         clip que salía a tope y hacía entrar al otro desde cero, y si se
         arrancaba ya pasado el fundido, el clip volvía a entrar desde el
         silencio. Ley de igual potencia en las dos: sin(π/2·x); la del clip
         puede llevar otra (`cei`/`ces`, ver `curvaFundido` en COMÚN). */
      /* `fi: 0` es entrar SIN rampa —un clip sin anticlic—: con el mínimo de
         una muestra, la primera salía a cero y el golpe perdía su pico. */
      const fi = ev.fi === 0 ? 0 : Math.max(1, Math.min(ev.fi || 1, dur)), fo = Math.max(1, Math.min(ev.fo || 1, dur));
      const cfi = ev.cfi | 0, cfo = ev.cfo | 0, cs = ev.cs, ce = ev.ce;
      for (let i = 0; i < len; i++) {
        const t = start + i, abs = t - ev.s, rem = ev.e - t;
        let g = ev.g;
        if (abs < fi) g *= Math.sin(Math.PI * 0.5 * abs / fi);
        if (rem < fo) g *= Math.sin(Math.PI * 0.5 * Math.max(0, rem) / fo);
        if (cfi > 0 && t - cs < cfi) g *= curvaFundido(ev.cei, Math.max(0, t - cs) / cfi);
        if (cfo > 0 && ce - t < cfo) g *= curvaFundido(ev.ces, Math.max(0, ce - t) / cfo);
        for (let c = 0; c < out.length; c++) out[c][off + i] += tmp[Math.min(c, 1)][i] * g;
      }
    }

    for (let k = this.active.length - 1; k >= 0; k--) {
      if (f1 >= this.active[k].ev.e) { this.active[k].v.busy = false; this.active.splice(k, 1); }
    }
    /* Lo que ha llegado tarde del disco, a la interfaz: cada 8192 tramas y
       sólo si ha cambiado. */
    if (this.tardeN !== this.tardeEnv && (this.estN += n) >= 8192) {
      this.estN = 0; this.tardeEnv = this.tardeN;
      this.port.postMessage({ t: 'tarde', n: this.tardeN });
    }
    return true;
  }
}
registerProcessor('warp-proc', WarpProcessor);

/* ---------- Cuantizador de profundidad de bits (máster) ---------- */
class BitProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bits = 0;   // 0 = float, sin cuantizar
    this.ds = new Uint32Array([0x9E3779B9, 0x2545F491]);   // el generador del dither, uno por canal
    this.port.onmessage = e => {
      this.bits = e.data.bits | 0;
    };
  }
  process(inputs, outputs) {
    const i = inputs[0], o = outputs[0];
    if (!i || !i.length) return true;
    const q = this.bits > 0 && this.bits < 32 ? Math.pow(2, this.bits - 1) - 1 : 0;
    for (let c = 0; c < o.length; c++) {
      const s = i[Math.min(c, i.length - 1)], d = o[c];
      if (!s) { d.fill(0); continue; }
      if (!q) { d.set(s); continue; }
      /* El dither, con un generador por canal y semilla (5-dic-2026, fase 6
         del Mac), como MyCrush: con `Math.random()` —uno para todo el
         worklet, canal tras canal en cada bloque— el número de cada muestra
         dependía del tamaño del bloque. El mismo ruido triangular. */
      let ds = this.ds[Math.min(c, 1)];
      for (let k = 0; k < d.length; k++) {
        // dither TPDF de 1 LSB antes de cuantizar
        ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0; const u1 = ds / 4294967296;
        ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0;
        const dt = (u1 + ds / 4294967296 - 1) / q;
        d[k] = Math.round(Math.max(-1, Math.min(1, s[k] + dt)) * q) / q;
      }
      this.ds[Math.min(c, 1)] = ds;
    }
    return true;
  }
}
registerProcessor('bit-proc', BitProcessor);

/* ---------- Grabador multicanal ----------
   Acumula en bloques grandes en vez de enviar cada 128 muestras: con ocho
   pistas grabando a la vez, un mensaje por quantum saturaría el puente. */
class RecProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.on = false;
    this.nch = (o && o.processorOptions && o.processorOptions.nch) || 1;
    this.cap = 8192; this.fill = 0;
    this.acc = [];
    for (let c = 0; c < this.nch; c++) this.acc.push(new Float32Array(this.cap));
    /* MODO INTERNO, el de la Drum Aux (ver dauxGrabador). Dos diferencias:
       · Arranca en una MUESTRA —`f` en el mensaje—, la del primer pulso, y no
         en el bloque en que llega el mensaje. Para no depender de que el
         mensaje llegue a tiempo —sale detrás de `play()`, que planifica la
         primera ventana, y con el hilo cargado se medía llegando un bloque
         tarde—, el grabador guarda SIEMPRE los últimos 0,7 s en un anillo y
         al arrancar copia desde `f` aunque ya haya pasado.
       · Una entrada VACÍA se graba como silencio. Una interfaz siempre
         entrega algo; un pad de Drammar entre golpe y golpe, no. */
    this.hist = null; this.desde = 0;
    if (o && o.processorOptions && o.processorOptions.interno) {
      this.hist = [];
      for (let c = 0; c < this.nch; c++) this.hist.push(new Float32Array(32768));
    }
    this.port.onmessage = e => {
      if (e.data.on) { this.fill = 0; this.on = true; this.desde = e.data.f || 0; this.avisa = !!e.data.avisa; }
      else { this.on = false; this.flush(); this.port.postMessage({ done: true }); }
    };
  }
  flush() {
    if (!this.fill) return;
    const ch = [];
    for (let c = 0; c < this.nch; c++) ch.push(this.acc[c].slice(0, this.fill));
    this.port.postMessage({ ch: ch.map(x => x.buffer), n: this.fill }, ch.map(x => x.buffer));
    this.fill = 0;
  }
  process(inputs) {
    const i = inputs[0];
    if (this.hist) return this.interno(i);
    if (this.on && i && i.length) {
      /* Grabar en un hueco quiere saber en qué trama empieza lo grabado. */
      if (this.avisa) { this.avisa = false; this.port.postMessage({ f0: currentFrame }); }
      const n = i[0].length;
      if (this.fill + n > this.cap) this.flush();
      for (let c = 0; c < this.nch; c++) this.acc[c].set(i[Math.min(c, i.length - 1)], this.fill);
      this.fill += n;
    }
    return true;
  }
  interno(i) {
    const vacia = !i || !i.length, n = vacia ? 128 : i[0].length;
    const H = this.hist[0].length, M = H - 1, f1 = currentFrame + n;
    for (let c = 0; c < this.nch; c++) {
      const h = this.hist[c], x = vacia ? null : i[Math.min(c, i.length - 1)];
      for (let j = 0; j < n; j++) h[(currentFrame + j) & M] = x ? x[j] : 0;
    }
    if (!this.on) return true;
    let f = currentFrame;
    if (this.desde) {
      if (this.desde >= f1) return true;
      f = Math.max(this.desde, f1 - H);
      this.desde = 0;
    }
    while (f < f1) {
      const m = Math.min(f1 - f, this.cap - this.fill);
      if (m <= 0) { this.flush(); continue; }
      for (let c = 0; c < this.nch; c++) {
        const h = this.hist[c], a = this.acc[c];
        for (let j = 0; j < m; j++) a[this.fill + j] = h[(f + j) & M];
      }
      this.fill += m; f += m;
    }
    return true;
  }
}
registerProcessor('rec-proc', RecProcessor);

