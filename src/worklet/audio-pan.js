/* ============================================================================
   AUDIO PAN
   Dos repartos distintos, que no son lo mismo aunque el mando se llame igual:
     · PANEO   coloca la señal en el estéreo. La entrada se suma a mono y se
               reparte entre los dos lados, así que la posición manda de verdad
               y una fuente ya panoramizada se recoloca.
     · BALANCE deja cada canal donde está y sólo baja el contrario. Es lo que
               hace el mando de un amplificador doméstico: en un extremo no
               «mueve» la señal, apaga un lado.
   La regla de panorama es la misma familia que la del proyecto —0, −3 y −6 dB
   en los topes— pero aquí es del efecto, para poder tener un auto-pan que no
   bombee el nivel dentro de un proyecto que no use regla.

   DOPPLER (17-dic-2026, Lord Labsubs). La posición deja de ser un reparto y
   pasa a ser un SITIO: la fuente recorre una recta que pasa delante del
   oyente, a `dist` metros, de un extremo al otro de un `tramo` de metros. De
   ahí salen, con la física y sin trucos, las cuatro cosas que hacen creíble
   un paso:
     · el TONO. La señal llega con el retraso del camino, r/c, y como el
       camino cambia, el retraso cambia: acercándose sube y alejándose baja.
       No hay desafinador: es una línea de retardo leída a velocidad variable,
       que es lo que el aire hace. El cambio es mayor cuanto más cerca pasa
       (el giro de radial a lateral es más brusco) y cuanto más deprisa va.
     · el NIVEL, que cae con la distancia (1/r con el Aire al máximo).
     · el BRILLO: el aire se come los agudos con la distancia.
     · el LADO, que es el ángulo y no la posición: sen θ = x/r. Por eso de
       lejos casi no se mueve y el cruce por delante es rápido.
   Al retraso se le resta el de la distancia más corta (dist/c): en el centro
   el efecto no retrasa nada, no tiene latencia que declarar y sale a nivel
   unidad, y con el Doppler apagado es el de siempre, bit a bit.
   ========================================================================== */
/* La velocidad del sonido en el aire a 20 °C, en m/s. */
const APAN_C = 343;
class ApanProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { pos: 0, modo: 0, ley: 0, lfo: 0, forma: 0, sync: 1, div: 2,
               rate: 1, depth: 0.8, fase: 0, bpm: 120,
               doppler: 0, dist: 3, tramo: 40, aire: 0.5 };
    this.f = 0;                                   // fase del LFO, 0..1
    /* Las líneas del Doppler se piden al encenderlo: con él apagado el estado
       es el de antes y el sueño del motor lo ve igual. El largo, el del peor
       caso de los mandos —100 m de más camino, 0,29 s— redondeado a potencia
       de dos: 16.384 muestras a 48 kHz. */
    this.dl = null; this.dr = null; this.dm = 0; this.dw = 0;
    this.dx = 0; this.dd = 3; this.dt = 0;      // posición, distancia y retraso suavizados
    this.fl = 0; this.fr = 0;                   // el filtro del aire, por canal
    this.dOn = false;
    /* Contestar al ping no es opcional: el motor espera el pong antes de
       arrancar un render offline, y un procesador que no contesta obliga a
       esperar el plazo entero y se arriesga a empezar sin sus parametros. */
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
  }
  /* Ganancia del lado que suena, relativa al centro, y su compensación.
     Misma forma que en el mezclador: se sigue la curva del propio reparto y
     no una recta, para que el nivel quede plano en todo el recorrido. */
  comp(pos) {
    const k = [0, 3, 6][Math.round(this.p.ley)] || 0;
    if (!k) return 1;
    const g = Math.SQRT2 * Math.cos((1 - Math.min(1, Math.abs(pos))) * Math.PI / 4);
    return Math.pow(g, -k / 3.0103);
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const L = out[0], R = out[1] || out[0];
    const iL = inp && inp[0] ? inp[0] : null;
    const iR = inp && inp[1] ? inp[1] : iL;
    const n = L.length;
    if (!iL) { L.fill(0); R.fill(0); return true; }

    const p = this.p;
    const DIV = [4, 2, 1, 0.5, 1 / 3, 0.25, 1 / 6, 8, 16, 32];   // en negras; 2, 4 y 8 compases, al final
    // el LFO sincronizado cuenta en pulsos; el libre, en hercios
    const hz = p.sync > 0.5
      ? (p.bpm / 60) / Math.max(1e-6, DIV[Math.round(p.div)] || 1)
      : Math.max(0.02, p.rate);
    const dPh = hz / sampleRate;
    const conLfo = p.lfo > 0.5;
    const desfase = (p.fase || 0) / 360;
    const balance = p.modo > 0.5;
    const dop = p.doppler > 0.5;
    if (dop && !this.dl) {
      let n2 = 1; while (n2 < 0.3 * sampleRate + 8) n2 <<= 1;
      this.dl = new Float32Array(n2); this.dr = new Float32Array(n2); this.dm = n2 - 1; this.dw = 0;
    }
    /* Constantes del Doppler, una vez por bloque. La posición y la distancia
       se suavizan en 30 ms: un mando o una automatización llegan a saltos, y
       un salto del retraso es un chasquido de tono. La cuadrada del LFO pasa
       así a ser un zumbido de ida y vuelta, que es lo que haría de verdad. */
    const media = Math.max(0.5, p.tramo) / 2;
    const dist = Math.max(0.1, p.dist);
    const aire = Math.max(0, Math.min(1, p.aire));
    const kS = 1 - Math.exp(-1 / (0.03 * sampleRate));
    const mPorM = sampleRate / APAN_C;          // muestras de retraso por metro
    const wF = 2 * Math.PI * 40000 / sampleRate;

    for (let i = 0; i < n; i++) {
      let pos = p.pos;
      if (conLfo) {
        const x = (this.f + desfase) % 1;
        let w;
        const forma = Math.round(p.forma);
        if (forma === 0) w = Math.sin(2 * Math.PI * x);
        else if (forma === 1) w = 4 * Math.abs(x - 0.5) - 1;   // triángulo −1..1
        else {
          /* LA CUADRADA, CON LOS CANTOS EN 4 ms (11-oct-2026). Un salto
             instantáneo de la posición es un escalón en la ganancia de cada
             lado, y un escalón se oye como un clic en cada cambio. Los dos
             cantos se recorren en medio seno de 4 ms —o en un cuarto de ciclo
             si el LFO va tan deprisa que no caben—: de oído sigue siendo un
             salto, y ya no chasquea. */
          const e = Math.min(0.25, 0.004 * hz) / 2;
          if (x < e) w = Math.sin(Math.PI / 2 * x / e);
          else if (x > 1 - e) w = Math.sin(Math.PI / 2 * (x - 1) / e);
          else if (Math.abs(x - 0.5) < e) w = -Math.sin(Math.PI / 2 * (x - 0.5) / e);
          else w = x < 0.5 ? 1 : -1;
        }
        pos = pos + w * p.depth;
        this.f += dPh; if (this.f >= 1) this.f -= 1;
      }
      if (pos > 1) pos = 1; else if (pos < -1) pos = -1;

      let sL = iL[i], sR = iR[i];
      if (dop) {
        const xT = pos * media;
        if (!this.dOn) {                         // al encender, sin deslizarse desde donde estaba
          this.dOn = true; this.dx = xT; this.dd = dist;
          this.dt = (Math.sqrt(xT * xT + dist * dist) - dist) * mPorM;
          this.fl = sL; this.fr = sR;
        }
        this.dx += (xT - this.dx) * kS;
        this.dd += (dist - this.dd) * kS;
        const x = this.dx, d = this.dd;
        const r = Math.sqrt(x * x + d * d);
        /* El retraso, con la velocidad de cambio acotada a media muestra por
           muestra: el tono queda entre ×0,5 y ×1,5. Sin tope, una fuente que
           se aleja más deprisa que el sonido leería hacia atrás. */
        let dT = (r - d) * mPorM - this.dt;
        if (dT > 0.5) dT = 0.5; else if (dT < -0.5) dT = -0.5;
        this.dt += dT;
        const w = this.dw;
        this.dl[w] = sL; this.dr[w] = sR;
        this.dw = (w + 1) & this.dm;
        let rd = this.dt; if (rd > this.dm - 2) rd = this.dm - 2;
        const ri = Math.floor(rd), fr = rd - ri;
        const a0 = (w - ri) & this.dm, a1 = (w - ri - 1) & this.dm;
        const yL = this.dl[a0] + (this.dl[a1] - this.dl[a0]) * fr;
        const yR = this.dr[a0] + (this.dr[a1] - this.dr[a0]) * fr;
        /* Nivel (d/r)^Aire y aire que oscurece: un polo que en el centro está
           a 40 kHz —no se oye— y baja con (d/r)^(1,5·Aire). */
        const lq = Math.log(d / r);
        const g = Math.exp(aire * lq);
        const af = 1 - Math.exp(-wF * Math.exp(1.5 * aire * lq));
        this.fl += (yL - this.fl) * af; this.fr += (yR - this.fr) * af;
        sL = this.fl * g; sR = this.fr * g;
        if (!(this.fl === this.fl) || !(this.fr === this.fr)) { this.fl = 0; this.fr = 0; }
        pos = x / r;                             // el lado es el ángulo
      } else if (this.dl) {
        /* Apagado, la línea se sigue llenando: al volver a encenderlo, lo que
           lee es lo que sonó y no un hueco. */
        this.dOn = false;
        this.dl[this.dw] = sL; this.dr[this.dw] = sR;
        this.dw = (this.dw + 1) & this.dm;
      }

      // reparto a potencia constante sobre la posición
      const x2 = (pos + 1) / 2;
      const gL = Math.cos(x2 * Math.PI / 2), gR = Math.sin(x2 * Math.PI / 2);
      const c = this.comp(pos);
      if (balance) {
        // cada canal se queda donde está: sólo se atenúa el contrario
        L[i] = sL * gL * Math.SQRT2 * c;
        R[i] = sR * gR * Math.SQRT2 * c;
      } else {
        /* El factor es √2 y no 2. Con 2, en el centro cada lado recibía
           m·cos(π/4)·2 = m·1,414: el efecto subía 3 dB con sólo insertarlo, y
           un efecto en su valor de fábrica tiene que ser transparente.
           Con √2 el centro sale a nivel y el tope queda en +3 dB, que es
           exactamente lo que hace el paneo del propio canal. */
        const m = (sL + sR) * 0.5;
        L[i] = m * gL * Math.SQRT2 * c;
        R[i] = m * gR * Math.SQRT2 * c;
      }
    }
    return true;
  }
}
registerProcessor('apan-proc', ApanProcessor);

/* ============================================================================
   SEGUIDOR DE ENVOLVENTE · el detector de Filtr
   No filtra: SÓLO mide. Saca la envolvente de lo que entra como una señal de
   audio de 0 a 1, y quien la usa la conecta a un AudioParam de tasa de audio
   —en Filtr, al `detune` del biquad—. Así el barrido lo calcula el hilo de
   audio muestra a muestra, y el filtro puede seguir siendo el nodo nativo.
   El detector es de PICO con dos constantes de tiempo, que es lo que espera
   quien ha usado un auto-wah: sube con el ataque y baja con la caída. Y mira
   el MÁXIMO de los dos canales y no su suma: una señal con los canales en
   contrafase se cancela al sumarla y el seguidor se quedaría quieto delante de
   algo que suena.
   ========================================================================= */
class EnvFolProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { atk: 0.01, rel: 0.2 };
    this.e = 0;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
  }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const o = out[0], n = o.length, p = this.p, sr = sampleRate;
    /* Un polo por cada sentido. El tiempo es el que tarda en recorrer el 63 %,
       que es la convención de toda la vida y la misma que usa el compresor. */
    const ca = 1 - Math.exp(-1 / (Math.max(0.0002, p.atk) * sr));
    const cr = 1 - Math.exp(-1 / (Math.max(0.005, p.rel) * sr));
    /* DOS ENTRADAS: la 0 es la señal de aquí y la 1 el disparo externo que
       engancha el motor. Con algo conectado en la 1 manda ésa y la de aquí no
       se mira — el filtro sigue filtrando lo de aquí; lo que viene de fuera es
       sólo la envolvente. Se distingue por si el navegador entrega canales:
       una entrada sin conectar llega vacía, y es la misma prueba que usa la
       portadora externa de Marps. */
    const ext = inputs[1];
    const hayExt = !!(ext && ext.length && ext[0] && ext[0].length);
    const inp = hayExt ? ext : inputs[0];
    const L = (inp && inp[0]) ? inp[0] : null;
    const R = (inp && inp[1]) ? inp[1] : L;
    for (let i = 0; i < n; i++) {
      const x = L ? Math.max(Math.abs(L[i]), Math.abs(R[i])) : 0;
      /* Con la fuente callada Web Audio entrega la entrada VACÍA, y entonces
         `x` vale 0 y la envolvente CAE, que es lo correcto: rendirse aquí
         dejaría el filtro clavado donde estuviera al parar el sonido. */
      this.e += (x - this.e) * (x > this.e ? ca : cr);
      if (!(this.e >= 0)) this.e = 0;          // atrapa NaN, que se quedaría a vivir
      o[i] = this.e;
    }
    for (let c = 1; c < out.length; c++) out[c].set(o);
    return true;
  }
}
registerProcessor('envfol-proc', EnvFolProcessor);

