/* ============================================================================
   DESPHAS · phaser de 6 o 12 etapas
   Modelo del comportamiento del Moog MF-103 12-Stage Phaser —un Moogerfooger,
   no un Minifooger—, no una copia de su circuito. Lo que define a ese aparato y
   hay que clavar son cuatro cosas:
     1 · Doce etapas de paso-todo, conmutables a seis. Cada par de etapas pone
         una muesca, así que doce dan seis muescas y seis dan tres: la
         diferencia no es «más efecto», es otro peine.
     2 · Un barrido de SEIS OCTAVAS. Casi todos los phasers se mueven en dos o
         tres; ése es el motivo de que el MF-103 suene a barrido de sintetizador
         y no a pedal.
     3 · El LFO llega a RANGO DE AUDIO —hasta 250 Hz en su posición alta—, y
         cruzando hacia arriba deja de ser un barrido para volverse modulación.
         Ese cruce es parte del instrumento, igual que en el Gristleizer.
     4 · Un DRIVE de entrada que satura de verdad antes de la cadena.
   La onda del LFO es triangular y no se elige: en el original tampoco.
   ========================================================================== */
class DesphasProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { stages: 1, sweep: 0.35, res: 0.4, rate: 0.5, amt: 0.6,
               sync: 0, div: 2, drive: 0.25, mix: 1, out: 0, bpm: 120 };
    this.f = 0;                                    // fase del LFO, 0..1
    this.z = [new Float32Array(12), new Float32Array(12)];   // estado por canal
    this.fb = [0, 0];
    /* La saturación de entrada, a ×8; y el seco —que es la mitad de la muesca—
       con el mismo retraso, o la suma dejaría de ser un phaser. */
    this.sobre = [new Sobre(8), new Sobre(8)];
    this.b8 = new Float32Array(8);
    this.sRet = [new WpRetardo(SOBRE8_LAT), new WpRetardo(SOBRE8_LAT)];
    /* Contestar al ping no es opcional: el motor espera el pong antes de
       arrancar un render offline, y un procesador que no contesta obliga a
       esperar el plazo entero y se arriesga a empezar sin sus parametros. */
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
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
    const hz = p.sync > 0.5
      ? (p.bpm / 60) / Math.max(1e-6, DIV[Math.round(p.div)] || 1)
      : Math.max(0.01, p.rate);
    const dPh = hz / sampleRate;
    const N = Math.round(p.stages) > 0.5 ? 12 : 6;
    /* La realimentación se queda por debajo de 0,93. Con doce etapas de
       paso-todo el lazo tiene ganancia unidad a la frecuencia de cada muesca:
       llegar a 1 no es «más resonante», es un oscilador. */
    const res = Math.min(0.93, Math.max(0, p.res) * 0.93);
    const gIn = 1 + p.drive * 11;
    /* El drive no puede subir el nivel, o el mando deja de ser un color y pasa
       a ser un volumen disfrazado. La compensación es la ganancia del tanh en
       el origen, que es justo `gIn`. */
    const cIn = 1 / (1 + p.drive * 8);
    const mix = Math.min(1, Math.max(0, p.mix));
    const gOut = Math.pow(10, (p.out || 0) / 20);
    const zL = this.z[0], zR = this.z[1];
    const nyq = sampleRate * 0.45;

    for (let i = 0; i < n; i++) {
      // triangular, como el original: −1..1
      const w = 4 * Math.abs(this.f - 0.5) - 1;
      this.f += dPh; if (this.f >= 1) this.f -= 1;
      /* Seis octavas desde 40 Hz para el mando, y el LFO mueve hasta tres más
         a cada lado dentro de ese recorrido. */
      let fc = 40 * Math.pow(2, 6 * p.sweep + w * p.amt * 3);
      if (fc < 20) fc = 20; else if (fc > nyq) fc = nyq;
      const t = Math.tan(Math.PI * fc / sampleRate);
      const a = (t - 1) / (t + 1);

      for (let c = 0; c < 2; c++) {
        const ent = c === 0 ? iL[i] : iR[i];
        const z = c === 0 ? zL : zR;
        /* EL DRIVE, A ×8. Con el drive a fondo la curva mete armónicos muy por
           encima de Nyquist: aliasaba a −28 dB con una nota a 7,3 kHz. El
           seco sale por su línea, con las mismas `SOBRE8_LAT` muestras. */
        const b8 = this.b8;
        this.sobre[c].sube(ent, b8);
        for (let k = 0; k < 8; k++) b8[k] = tanhR(b8[k] * gIn);
        const sat = this.sobre[c].baja(b8);
        const seco = this.sRet[c].process(ent);
        let x = sat * cIn + this.fb[c] * res;
        /* Paso-todo de primer orden, forma directa con un solo estado. Las N
           etapas comparten coeficiente porque en el original también van todas
           a la misma frecuencia: lo que las distingue es el orden, no el corte. */
        for (let k = 0; k < N; k++) {
          const y = a * x + z[k];
          z[k] = x - a * y;
          x = y;
        }
        this.fb[c] = x;
        /* La suma 50/50 del seco con el desplazado es lo que hace la muesca. Con
           MEZCLA a 1 sale esa suma —el phaser de verdad— y bajándola se vuelve
           al seco. */
        const v = seco + (((seco + x) * 0.5) - seco) * mix;
        if (c === 0) L[i] = v * gOut; else R[i] = v * gOut;
      }
    }
    /* EL RESIDUO, A CERO (3-dic-2026). Después de sonar, lo que queda en los
       paso-todo y en la realimentación —de 32 bits— baja hasta los
       desnormales (~1e-44) y circula ahí para siempre: la salida no vuelve a
       cero exacto y el motor nativo no la podía dormir. Por debajo de 1e-30 se
       pone a cero, una vez por bloque: está unos 600 dB por debajo de lo que
       se oye. Lo pidió Lord Labsubs: «Sí, ponlo a cero». */
    for (let c = 0; c < 2; c++) {
      const z = this.z[c];
      for (let k = 0; k < z.length; k++) if (z[k] < 1e-30 && z[k] > -1e-30) z[k] = 0;
      if (this.fb[c] < 1e-30 && this.fb[c] > -1e-30) this.fb[c] = 0;
    }
    return true;
  }
}
registerProcessor('desphas-proc', DesphasProcessor);

/* ============================================================================
   FLANGELICO · flanger con matriz de filtros
   Modelo del Electro-Harmonix Deluxe Electric Mistress. Tres mandos y un
   interruptor, y el interruptor es lo que lo distingue de cualquier otro
   flanger:
     · RECORRIDO fija el límite GRAVE del barrido —cuánto se mete el peine en
       los graves—, no la profundidad centrada en un punto medio;
     · COLOR es la regeneración, y llega hasta la auto-oscilación, que en el
       original está documentada como comportamiento normal y no como avería;
     · MATRIZ desengancha el LFO y CONGELA el peine. Deja de ser un flanger y
       pasa a ser una matriz de filtros fija: RECORRIDO la coloca y COLOR dice
       cuánto filtra. La velocidad deja de hacer nada, igual que en el pedal.
   El retardo se lee con Hermite de cuatro puntos y no con interpolación lineal:
   en un peine que se mueve, la lineal es un filtro de agudos cuyo corte cambia
   con la parte fraccionaria, y eso se oye como un barrido que se apaga.
   ========================================================================== */
class FlangelicoProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { rate: 0.35, range: 0.5, color: 0.6, matrix: 0,
               sync: 0, div: 2, ancho: 0, mix: 1, out: 0, bpm: 120 };
    this.f = 0;
    this.N = Math.max(512, Math.ceil(sampleRate * 0.03));    // 30 ms de sobra
    this.b = [new Float32Array(this.N), new Float32Array(this.N)];
    this.w = 0;
    this.fb = [0, 0];
    /* Contestar al ping no es opcional: el motor espera el pong antes de
       arrancar un render offline, y un procesador que no contesta obliga a
       esperar el plazo entero y se arriesga a empezar sin sus parametros. */
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
  }
  leer(buf, d) {
    const N = this.N;
    let r = this.w - d;
    while (r < 0) r += N;
    while (r >= N) r -= N;
    const i = Math.floor(r), fr = r - i;
    const a0 = buf[(i - 1 + N) % N], a1 = buf[i % N],
          a2 = buf[(i + 1) % N], a3 = buf[(i + 2) % N];
    const c1 = 0.5 * (a2 - a0);
    const c2 = a0 - 2.5 * a1 + 2 * a2 - 0.5 * a3;
    const c3 = 0.5 * (a3 - a0) + 1.5 * (a1 - a2);
    return ((c3 * fr + c2) * fr + c1) * fr + a1;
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
    const hz = p.sync > 0.5
      ? (p.bpm / 60) / Math.max(1e-6, DIV[Math.round(p.div)] || 1)
      : Math.max(0.02, p.rate);
    const dPh = hz / sampleRate;
    const matriz = Math.round(p.matrix) > 0.5;
    const dMin = 0.0003 * sampleRate;                       // 0,3 ms
    const dMax = (0.0003 + 0.0117 * Math.min(1, Math.max(0, p.range))) * sampleRate;
    const col = Math.min(1, Math.max(0, p.color));
    const fbG = col * 0.97;
    const mix = Math.min(1, Math.max(0, p.mix));
    const gOut = Math.pow(10, (p.out || 0) / 20);
    const desf = (p.ancho || 0) / 360;
    const bL = this.b[0], bR = this.b[1];

    for (let i = 0; i < n; i++) {
      bL[this.w] = iL[i] + this.fb[0] * fbG;
      bR[this.w] = iR[i] + this.fb[1] * fbG;
      for (let c = 0; c < 2; c++) {
        let d;
        if (matriz) {
          // congelado: RECORRIDO coloca el peine y la velocidad no hace nada
          d = dMax;
        } else {
          const x = (this.f + (c ? desf : 0)) % 1;
          const w2 = 4 * Math.abs(x - 0.5) - 1;               // triángulo −1..1
          d = dMin + (dMax - dMin) * (0.5 + 0.5 * w2);
        }
        const v = this.leer(c === 0 ? bL : bR, d);
        /* El lazo se cierra con un `tanh` suave: con COLOR arriba el original
           se auto-oscila —y eso se conserva a propósito—, pero en digital una
           realimentación de 0,97 sin nada que la sujete crece sin techo. */
        this.fb[c] = Math.tanh(v * 0.8) * 1.25;
        const seco = c === 0 ? iL[i] : iR[i];
        const hum = (seco + v) * 0.5;                          // el peine
        const y = (seco + (hum - seco) * mix) * gOut;
        if (c === 0) L[i] = y; else R[i] = y;
      }
      if (!matriz) { this.f += dPh; if (this.f >= 1) this.f -= 1; }
      this.w++; if (this.w >= this.N) this.w = 0;
    }
    return true;
  }
}
registerProcessor('flangelico-proc', FlangelicoProcessor);

