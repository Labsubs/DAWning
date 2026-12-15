/* ============================================================================
   WS01/W · moldeador por tabla de transferencia
   Es el MOLDEADOR de Modulor sacado a efecto suelto, y viene de vuelta de
   BouncingGrooves, donde se montó primero con estos mismos cinco mandos. No es
   un saturador con un mando de forma: es una TABLA. La muestra entra por un eje
   y sale lo que la curva diga en ese punto, que es lo que hacía el 01/W con sus
   sesenta «wave shaping tables». De ahí sus armónicos impares a puñados.

   Los dos mandos que deciden POR DÓNDE se lee:
     · EMPUJE es cuánta tabla se recorre. Con poco se lee sólo el centro —casi
       recto en casi todas, y por eso el efecto entra discreto— y a fondo se
       recorre entera. En el aparato eso lo decidía el NIVEL de la muestra.
     · SESGO es por dónde se entra, y es lo que saca los armónicos PARES:
       desplazar la señal antes de una no linealidad es LO QUE HACE los pares,
       aquí igual que en la simetría de un plegador. Además mueve el timbre
       entero, porque cada tramo de la tabla es otra curva.

   NO HAY SOBREMUESTREO, y es a propósito: con CICLO 10 la curva mete armónicos
   muy por encima de Nyquist y lo que vuelve es parte del sonido de esto. Lo
   mismo pasa en Modulor y lo mismo pasaba en el 01/W.

   TRES DIFERENCIAS con el bucle de BouncingGrooves, ninguna de las cuales
   cambia una sola muestra con los mandos quietos —está medido, muestra a
   muestra, en `probar_ws01`—:
     · los mandos son AudioParams y no mensajes por el puerto, así que un
       carril de automatización sobre EMPUJE conserva sus rampas exactas en vez
       de escalonarse al ritmo del reloj. Es justo el gesto del dispositivo:
       una envolvente apuntando a EMPUJE es lo que tenía el aparato.
     · el bucle va por MUESTRA y dentro por canal, y no al revés, que es como
       está escrito el resto de este archivo. Los dos canales comparten la
       lectura de la tabla en el sesgo y la ganancia de salida, que así se
       calculan una vez y no dos.
     · la TABLA sigue viajando por el puerto: es una elección, no un valor, y
       un AudioParam la interpolaría al cambiarla.
   CAMBIAR DE TABLA no es un salto: durante 10 ms suenan las dos, la vieja
   bajando y la nueva subiendo, cada una con su propia lectura en el sesgo. De
   golpe, cambiar la curva a media onda era un chasquido de 1,7 de pico en la
   segunda diferencia (`probar_ws01`). La tabla que llega antes de la primera
   muestra —la del proyecto, al montar— entra sin fundido.
   ========================================================================== */
class Ws01Processor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'drive', defaultValue: 55, minValue: 0, maxValue: 100, automationRate: 'a-rate' },
      { name: 'bias', defaultValue: 50, minValue: 0, maxValue: 100, automationRate: 'a-rate' },
      { name: 'out', defaultValue: 0, minValue: -24, maxValue: 6, automationRate: 'a-rate' },
      { name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'a-rate' }
    ];
  }
  constructor() {
    super();
    this.tab = 0;
    /* Bloqueador de continua por canal, un polo a 5 Hz. NO es opcional: una no
       linealidad con sesgo saca un desplazamiento fijo, y eso es un golpe al
       entrar y al salir. Lo gordo se quita restando la tabla leída en el sesgo
       —exacto— y esto recoge lo que sí depende de la señal. */
    this.dx = new Float64Array(2); this.dy = new Float64Array(2);
    /* Lo que sólo depende del sesgo y de la tabla, memorizado: con los mandos
       quietos la lectura de `base` y el `pow` de la salida se hacen una vez y
       no en cada muestra. */
    this.oPrev = NaN; this.og = 1;
    this.bPrev = NaN; this.kPrev = -1; this.base = 0;
    this.vieja = 0; this.xf = 0; this.XF = Math.round(0.01 * sampleRate); this.suena = false;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t === 'p' && m.k === 'tab') {
        const k = Math.max(0, Math.min(WS_N - 1, Math.round(+m.v) || 0));
        if (k === this.tab) return;
        if (this.suena) { this.vieja = this.xf > 0 ? this.vieja : this.tab; this.xf = this.XF; }
        this.tab = k;
      }
    };
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nCh = out.length;
    const dP = params.drive, bP = params.bias, oP = params.out, mP = params.mix;
    const dN = dP.length > 1, bN = bP.length > 1, oN = oP.length > 1, mN = mP.length > 1;
    const k = this.tab, DX = this.dx, DY = this.dy, kv = this.vieja, XF = this.XF;
    this.suena = true;
    const ent = [];
    for (let c = 0; c < nCh; c++) ent.push(inp && inp.length ? (inp[c] || inp[0]) : null);
    for (let i = 0; i < n; i++) {
      /* De 0,5 a 4: con el mando a cero la tabla se lee sólo por su mitad
         central y con el mando a fondo se recorre entera y algo más. */
      const g = 0.5 + (dN ? dP[i] : dP[0]) / 100 * 3.5;
      const off = (bN ? bP[i] : bP[0]) / 100 * 2 - 1;
      if (off !== this.bPrev || k !== this.kPrev) {
        this.bPrev = off; this.kPrev = k; this.base = wsLee(k, off);
      }
      const ov = oN ? oP[i] : oP[0];
      if (ov !== this.oPrev) { this.oPrev = ov; this.og = Math.pow(10, ov / 20); }
      const mix = mN ? mP[i] : mP[0], base = this.base, og = this.og;
      // el fundido de la tabla: lo que queda de la vieja, de 1 a 0
      const a = this.xf > 0 ? this.xf-- / XF : 0, bv = a ? wsLee(kv, off) : 0;
      for (let c = 0; c < nCh; c++) {
        const src = ent[c], x = src ? src[i] : 0;
        let z = wsLee(k, x * g + off) - base;
        if (a) z += (wsLee(kv, x * g + off) - bv - z) * a;
        /* El 1e-20 es contra los subnormales: la cola del bloqueador baja hasta
           donde la aritmética se vuelve lentísima y ahí no hay nada que oír. */
        const y = z - DX[c] + 0.99929 * DY[c] + 1e-20;
        DX[c] = z; DY[c] = y;
        out[c][i] = x + (y * og - x) * mix;
      }
    }
    return true;
  }
}
registerProcessor('ws01-proc', Ws01Processor);

/* ============================================================================
   BEATFLUX · captura en la rejilla y repite
   No imita a ningun aparato: lo que modela es LA REJILLA DE DAWNING. Las
   ranuras se numeran desde el pulso cero del proyecto y se agrupan de `rep` en
   `rep`: la primera de cada grupo GRABA mientras suena en directo, y las demas
   salen de lo grabado en vez de la entrada.

   ES EL PRIMER EFECTO QUE SABE DONDE ESTA. Hasta hoy los sincronizados corrian
   libres a partir de un numero de BPM y su fase arrancaba donde le pillara;
   aqui llega el ancla del transporte —pulso, instante y segundos por pulso— y
   la posicion se calcula con el reloj de muestras del propio worklet, asi que
   el corte cae EN el pulso y no cerca.

   EL AZAR ES UNA FUNCION DE LA POSICION, NO UN DADO. Es la decision que mas
   importa de todo el dispositivo: si la probabilidad se sorteara con
   `Math.random()`, lo exportado no seria lo que se oye —cada render daria otro
   patron— y eso es el peor fallo posible en un DAW. Aqui se siembra con el
   INDICE DE RANURA, asi que la misma ranura decide siempre lo mismo: en vivo,
   al exportar y manana. La semilla del dispositivo desplaza el patron entero
   sin volverlo impredecible.

   BUFER PROPIO Y NO ANILLO. La primera version guardaba la entrada en un anillo
   y las repeticiones leian hacia atras; con dieciseis repeticiones de media
   nota el cabezal de escritura daba la vuelta y se comia su propia captura. Se
   graba en un bufer dedicado que NADIE pisa mientras se repite, y con eso el
   numero de repeticiones deja de tener limite fisico.

   EL GROOVE VIAJA EN EL ANCLA. Con AL GROOVE la rejilla de ranuras se
   deforma como la del proyecto: el ancla trae el retraso del paso impar (`gd`,
   en pulsos) y el paso (`gp`), y cada pareja de pasos se parte en el impar,
   que cae `gd` mas tarde —el primero se estira y el segundo se encoge, en
   recta—. Una ranura que empieza en un paso impar empieza tarde, como la nota
   de un clip; las divisiones mas finas que el paso se reparten en proporcion,
   y las de tresillo van rectas, como en los secuenciadores euclideos. Con la
   rejilla deformada las ranuras ya no miden lo mismo, y la repeticion se lee
   a SU velocidad, sin estirarse: si la ranura es mas corta se corta, y si es
   mas larga le sigue silencio. Estirarla la desafinaria.
   DESPLAZAR corre la rejilla entera de 0 a 15 semicorcheas, como el Offset de
   un Beat Repeat: con 1/4, desplazar 2 captura desde la corchea de despues
   del pulso.
   ========================================================================== */
const BF_DIVS = [2, 1, 2 / 3, 0.5, 1 / 3, 0.25, 1 / 6, 0.125];   // en pulsos
/* La rejilla con groove, en pulsos: de la recta a la desplazada y vuelta. `P`
   es el paso y `d` el retraso del impar, 0 <= d < P. */
function bfGroove(x, P, d) {
  const k = Math.floor(x / (2 * P)), y = x - 2 * k * P;
  return 2 * k * P + (y < P ? y * (P + d) / P : P + d + (y - P) * (P - d) / P);
}
function bfRecto(x, P, d) {
  const k = Math.floor(x / (2 * P)), y = x - 2 * k * P;
  return 2 * k * P + (y < P + d ? y * P / (P + d) : P + (y - P - d) * P / (P - d));
}
/* Ocho segundos por canal: la division mas larga son dos pulsos, y dos pulsos
   duran ocho segundos a 15 BPM. Por debajo de eso la captura se queda corta y
   la repeticion sale recortada —no rota—, que es el unico sitio donde este
   numero se nota. Son 3 MB por instancia. */
const BF_TAM = 8 * 48000;

class BeatFluxProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'gate', defaultValue: 100, minValue: 5, maxValue: 100, automationRate: 'k-rate' },
      { name: 'prob', defaultValue: 20, minValue: 0, maxValue: 100, automationRate: 'k-rate' },
      { name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'a-rate' }
    ];
  }
  constructor() {
    super();
    this.p = { div: 5, rep: 4, pitch: 0, rev: 0, sem: 1, grv: 0, desp: 0 };
    this.a0 = 0; this.a1 = 0;          // la ranura en curso, en pulsos, con el groove puesto
    this.cap = [new Float32Array(BF_TAM), new Float32Array(BF_TAM)];
    this.tr = null;                   // el ancla del transporte
    this.ranura = -1e9;               // indice de ranura de rejilla en curso
    this.fase = -1;                   // que puesto ocupa dentro del grupo
    this.act = false;                 // este grupo, capturado?
    this.j = 0;                       // muestras grabadas en la ranura 0
    this.largo = 0;                   // cuantas tiene la captura ya cerrada
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t === 'p') { this.p[m.k] = +m.v; return; }
      if (m.t === 'tr') {
        if (m.on) this.tr = m;
        /* Al parar se tira el estado entero: si se guardara, al volver a dar a
           reproducir la primera ranura seguiria a medio grabar y la primera
           repeticion saldria con media captura de la pasada anterior. */
        else { this.tr = null; this.ranura = -1e9; this.fase = -1; this.largo = 0; this.j = 0; }
      }
    };
  }
  /* Hash entero de 32 bits: el mismo indice de ranura da siempre el mismo
     numero, que es lo que hace que exportar y oir coincidan. */
  dado(n) {
    let x = (n | 0) ^ ((this.p.sem | 0) * 0x9E3779B1);
    x = Math.imul(x ^ (x >>> 16), 0x85EBCA6B);
    x = Math.imul(x ^ (x >>> 13), 0xC2B2AE35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nCh = out.length;
    const C = this.cap, tr = this.tr;
    const ent = [];
    for (let c = 0; c < nCh; c++) ent.push(inp && inp.length ? (inp[c] || inp[0]) : null);
    const mP = params.mix, mN = mP.length > 1;
    const gate = Math.max(0.05, params.gate[0] / 100);
    const prob = params.prob[0] / 100;
    const div = BF_DIVS[Math.max(0, Math.min(BF_DIVS.length - 1, Math.round(this.p.div) || 0))];
    const nrep = Math.max(2, Math.min(16, Math.round(this.p.rep) || 2));
    const semis = Math.max(-12, Math.min(12, this.p.pitch || 0));
    const rev = this.p.rev > 0.5;
    const off = Math.max(0, Math.min(15, Math.round(this.p.desp) || 0)) * 0.25;
    // el groove: con AL GROOVE, un groove puesto en el proyecto y una division que no sea de tresillo
    const tres = Math.abs(div * 8 - Math.round(div * 8)) > 1e-6;
    const gp = tr && +tr.gp > 0 ? +tr.gp : 0.25;
    const gd = tr && this.p.grv > 0.5 && !tres ? Math.max(0, Math.min(gp * 0.99, +tr.gd || 0)) : 0;

    for (let i = 0; i < n; i++) {
      const x0 = ent[0] ? ent[0][i] : 0;
      const x1 = nCh > 1 ? (ent[1] ? ent[1][i] : x0) : x0;
      let y0 = x0, y1 = x1;

      if (tr) {
        /* La posicion, con el reloj de muestras del worklet. `currentFrame + i`
           partido por `sampleRate` es el mismo reloj que `ctx.currentTime`, asi
           que esto es exacto muestra a muestra y no depende de cuando llego el
           ancla. */
        const pos = tr.b + ((currentFrame + i) / sampleRate - tr.ct) / tr.spb;
        const q = ((gd ? bfRecto(pos, gp, gd) : pos) - off) / div;
        /* Con groove el borde sale de una division y puede quedarse una
           millonesima corto: sin el margen, la ranura empezaria una muestra
           tarde. Recta, la cuenta es exacta y se deja como estaba. */
        const r = Math.floor(gd ? q + 1e-7 : q);
        if (r !== this.ranura) {
          this.ranura = r;
          if (gd) { this.a0 = bfGroove(r * div + off, gp, gd); this.a1 = bfGroove((r + 1) * div + off, gp, gd); }
          /* Una ranura de cada `nrep` GRABA; las demas repiten. Se cuenta con el
             indice de ranura y no con un contador propio, asi que saltar el
             cabezal no descoloca el patron: la ranura 40 decide lo mismo se
             llegue tocando o saltando. */
          const fase = ((r % nrep) + nrep) % nrep;
          /* Al salir de la ranura que graba, la captura se CIERRA con las
             muestras que de verdad pasaron, no con las que decia la cuenta:
             asi un cambio de tempo a mitad de ranura deja la captura del largo
             que sono, que es el que va a leerse. */
          if (this.fase === 0 && fase !== 0) this.largo = Math.min(this.j, BF_TAM);
          this.fase = fase;
          if (fase === 0) { this.act = prob >= 1 || this.dado(r) < prob; this.j = 0; }
        }
        if (this.fase === 0) {
          /* Graba SIEMPRE, se vaya a repetir o no: cuando `prob` decide que no,
             lo que se pierde es la repeticion, no la grabacion, y asi cambiar
             la probabilidad no tiene que esperar a la siguiente ranura. */
          if (this.j < BF_TAM) { C[0][this.j] = x0; if (nCh > 1) C[1][this.j] = x1; }
          this.j++;
        } else if (this.act && this.largo > 1) {
          /* Muestras dentro de la ranura. Recta, la ranura mide lo que la
             captura y basta la fraccion; con groove se cuentan desde donde
             empezo, y la puerta es de la ranura que suena. */
          const dentro = gd ? (pos - this.a0) * tr.spb * sampleRate : (q - r) * this.largo;
          const lim = gd ? (this.a1 - this.a0) * tr.spb * sampleRate * gate : this.largo * gate;
          if (dentro < lim) {
            /* El tono por repeticion es un cambio de velocidad de lectura: cada
               vuelta lee un semitono mas arriba o mas abajo que la anterior, que
               es el stutter que cae o que sube. Hacia arriba la lectura se sale
               del trozo antes de tiempo y lo que queda es SILENCIO: repetir la
               ultima muestra seria un chasquido, y volver al principio seria
               otra repeticion que nadie pidio. */
            let d = semis ? dentro * Math.pow(2, semis * this.fase / 12) : dentro;
            /* `d < largo` y el indice SUJETO, no `d <= largo - 1`. La
               diferencia es una muestra y un chasquido: `dentro` sale de
               `(q - r) * largo` y con `q` cerca de 11 esa resta deja un pelo de
               error, asi que la ultima muestra de la repeticion caia unas veces
               dentro y otras fuera —medido: se iba a silencio en las ranuras 9 y
               11 y no en las 1, 3, 5 y 7—. Un cero suelto en mitad de un bucle
               es un CLIC, y ademas salia distinto segun la ranura, que es lo
               contrario de lo que promete este dispositivo. */
            if (d < this.largo) {
              if (rev) d = this.largo - 1 - d;
              const ip = Math.min(this.largo - 1, Math.max(0, Math.floor(d))), fr = d - ip;
              const b2 = Math.min(this.largo - 1, ip + 1);
              y0 = C[0][ip] * (1 - fr) + C[0][b2] * fr;
              y1 = nCh > 1 ? C[1][ip] * (1 - fr) + C[1][b2] * fr : y0;
            } else { y0 = 0; y1 = 0; }
          } else { y0 = 0; y1 = 0; }     // la puerta: silencio hasta la siguiente
        }
      }
      const mix = mN ? mP[i] : mP[0];
      out[0][i] = x0 + (y0 - x0) * mix;
      if (nCh > 1) out[1][i] = x1 + (y1 - x1) * mix;
    }
    return true;
  }
}
registerProcessor('bflux-proc', BeatFluxProcessor);

