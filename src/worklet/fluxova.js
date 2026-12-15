/* ============================================================================
   FLUXOVA · desplazador de frecuencia
   Un desplazador de frecuencia NO es un cambio de tono. Un cambio de tono
   multiplica cada frecuencia por lo mismo y la serie armónica se conserva:
   la nota sube y sigue siendo una nota. Esto SUMA los mismos hercios a todo
   el espectro: 100 Hz arriba, un La de 220 con sus armónicos en 440, 660 y
   880 sale en 320, 540, 760 y 980, que ya no son armónicos de nada. De ahí el
   metal de campana, y de ahí que con unos pocos hercios —menos que la
   distancia entre dos armónicos— lo que sale sea un batido lento, un
   phaser que no vuelve.

   CÓMO SE HACE. La señal se parte en dos copias desfasadas 90° entre sí en
   toda la banda —la parte real y la imaginaria de su señal analítica— y se
   multiplican por un coseno y un seno del desplazamiento:
       arriba = I·cos φ − Q·sen φ        abajo = I·cos φ + Q·sen φ
   Cada una de las dos sale sola: la otra banda lateral se cancela. Es lo
   que hacía el desplazador de Harald Bode, que Moog fabricó como el 1630,
   con dos salidas, ARRIBA y ABAJO, y un mando que mezclaba las dos.

   LO QUE CUESTA ES EL DESFASE. Una transformada de Hilbert exacta no se
   puede hacer en tiempo real; lo que se hace son dos cadenas de allpass cuya
   DIFERENCIA de fase es 90° en la banda que importa. Aquí son dos cadenas de
   ocho secciones de segundo orden en z⁻², la segunda con una muestra de
   retardo delante, y cada sección cuesta una multiplicación:
       y[n] = c·(x[n] + y[n−2]) − x[n−2]
   Los dieciséis coeficientes son PROPIOS: se buscaron por minimax —el error
   máximo de fase en la banda, intercalando las dos cadenas— entre 2·10⁻⁴ y
   0,5 − 2·10⁻⁴ de la frecuencia de muestreo, que cubre de 20 Hz a 20 kHz a
   cualquier frecuencia de muestreo entre 44,1 y 96 kHz. Medido sobre 200 000
   frecuencias en esa banda, el error es de 0,032° como mucho: la banda que
   tiene que callar queda 71 dB por debajo. Por debajo de 10 Hz a 48 kHz el
   desfase se aleja de 90° y la banda contraria vuelve a asomar, que es donde
   no hay nada que desplazar.

   LO QUE NO SE PUEDE EVITAR: las dos cadenas son allpass de fase no lineal,
   y su retardo de grupo depende de la frecuencia —unos milisegundos en el
   grave, una fracción en el agudo—. No es una latencia que se pueda
   compensar, sino la dispersión de cualquier desplazador de este tipo, y por
   eso no se declara.

   LA REALIMENTACIÓN vuelve a meter lo desplazado a la entrada a través de un
   retardo: cada vuelta se desplaza otra vez, y lo que sale es la espiral
   —el «barberpole»— que sube o baja sin llegar nunca. Hasta 0,95, y con un
   tope de seguridad en el lazo que con señal normal no llega a tocar nada.

   ESPEJO desplaza el canal derecho en el sentido contrario: arriba en uno y
   abajo en el otro. Con pocos hercios es un batido que gira de un lado a
   otro.

   FRECUENCIA va de −500 a +500 Hz y el botón ×10 la multiplica —hasta
   ±5 kHz—: así el recorrido útil del mando es el de los desplazamientos que
   más se usan. Es una elección y va por el puerto, como ESPEJO.
   ========================================================================== */
const FLX_A = [0.07317143238750, 0.46253843263347, 0.77199923178633, 0.91312426903101,
  0.95570882515597, 0.97722844766522, 0.99218212720054, 0.99783373215947];
const FLX_B = [0.25367883057246, 0.64149188786817, 0.85907999391355, 0.94253460577428,
  0.96558665571158, 0.98640452178459, 0.99566766160459, 0.99934284765653];
const FLX_NS = 8;
class FluxovaProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'hz', defaultValue: 0, minValue: -500, maxValue: 500, automationRate: 'a-rate' },
      { name: 'fino', defaultValue: 0, minValue: -20, maxValue: 20, automationRate: 'a-rate' },
      { name: 'sent', defaultValue: 0, minValue: -1, maxValue: 1, automationRate: 'a-rate' },
      { name: 'fb', defaultValue: 0, minValue: 0, maxValue: 95, automationRate: 'a-rate' },
      { name: 'ret', defaultValue: 120, minValue: 1, maxValue: 1000, automationRate: 'a-rate' },
      { name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'a-rate' },
      { name: 'out', defaultValue: 0, minValue: -24, maxValue: 6, automationRate: 'a-rate' }
    ];
  }
  constructor() {
    super();
    this.espejo = 0;
    this.mul = 1;                             // el ×10 de FRECUENCIA
    this.ph = 0;                              // fase del oscilador, en vueltas
    /* Estado de las dos cadenas, por canal y por sección: x[n−1], x[n−2],
       y[n−1], y[n−2]. Y la muestra de retardo que lleva delante la B. */
    this.sa = [new Float64Array(FLX_NS * 4), new Float64Array(FLX_NS * 4)];
    this.sb = [new Float64Array(FLX_NS * 4), new Float64Array(FLX_NS * 4)];
    this.xb = new Float64Array(2);
    /* El retardo de la realimentación: un segundo y un poco de margen. El
       nodo es estéreo explícito (`WK_ESTEREO`), así que siempre hay dos
       canales, y el AudioParam ya sujeta RETARDO entre 1 ms y 1 s. */
    this.N = Math.ceil(sampleRate * 1.002) + 4;
    this.lin = [new Float32Array(this.N), new Float32Array(this.N)];
    this.w = 0;
    this.oPrev = NaN; this.og = 1;
    this.port.onmessage = ev => {
      const m = ev.data || {};
      if (m.t === 'p' && m.k === 'est') this.espejo = +m.v > 0.5 ? 1 : 0;
      else if (m.t === 'p' && m.k === 'x10') this.mul = +m.v > 0.5 ? 10 : 1;
    };
  }
  /* Una cadena de ocho allpass sobre una muestra. `e` es el estado del canal. */
  cadena(x, cs, e) {
    for (let k = 0, j = 0; k < FLX_NS; k++, j += 4) {
      const y = cs[k] * (x + e[j + 3]) - e[j + 1];
      e[j + 1] = e[j]; e[j] = x;
      e[j + 3] = e[j + 2]; e[j + 2] = y;
      x = y;
    }
    return x;
  }
  process(inputs, outputs, params) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nCh = out.length;
    const hP = params.hz, fP = params.fino, sP = params.sent, bP = params.fb, rP = params.ret, mP = params.mix, oP = params.out;
    const hN = hP.length > 1, fN = fP.length > 1, sN = sP.length > 1, bN = bP.length > 1, rN = rP.length > 1, mN = mP.length > 1, oN = oP.length > 1;
    const N = this.N, sr = sampleRate, DOSPI = 2 * Math.PI;
    for (let i = 0; i < n; i++) {
      const f = (hN ? hP[i] : hP[0]) * this.mul + (fN ? fP[i] : fP[0]);
      this.ph += f / sr;
      this.ph -= Math.floor(this.ph);
      const co = Math.cos(DOSPI * this.ph), si = Math.sin(DOSPI * this.ph);
      const sent = sN ? sP[i] : sP[0], gA = (1 + sent) / 2, gB = (1 - sent) / 2;
      const fb = (bN ? bP[i] : bP[0]) / 100;
      let lee = 0, fr = 0;
      if (fb > 0) {
        const d = (rN ? rP[i] : rP[0]) / 1000 * sr;
        const di = Math.floor(d); fr = d - di;
        lee = this.w - di; if (lee < 0) lee += N;
      }
      const ov = oN ? oP[i] : oP[0];
      if (ov !== this.oPrev) { this.oPrev = ov; this.og = Math.pow(10, ov / 20); }
      const mix = mN ? mP[i] : mP[0], og = this.og;
      for (let c = 0; c < nCh; c++) {
        const src = inp && inp.length ? inp[c] : null;
        const x = src ? src[i] : 0;
        let u = x;
        if (fb > 0) {
          const L = this.lin[c];
          const a = L[lee], b = L[lee === 0 ? N - 1 : lee - 1];
          let r = a + (b - a) * fr;
          // el tope del lazo: con señal normal no se alcanza
          if (r > 4) r = 4; else if (r < -4) r = -4;
          u += fb * r;
        }
        /* El 1e-20 es contra los subnormales: con silencio las colas de los
           allpass casi unitarios bajan hasta donde la aritmética se vuelve
           lentísima. */
        u += 1e-20;
        const I = this.cadena(u, FLX_A, this.sa[c]);
        const Q = this.cadena(this.xb[c], FLX_B, this.sb[c]);
        this.xb[c] = u;
        const s2 = (c === 1 && this.espejo) ? -si : si;
        const arriba = I * co - Q * s2, abajo = I * co + Q * s2;
        const y = gA * arriba + gB * abajo;
        this.lin[c][this.w] = y;
        out[c][i] = x + (y * og - x) * mix;
      }
      this.w = this.w + 1 === N ? 0 : this.w + 1;
    }
    return true;
  }
}
registerProcessor('fluxova-proc', FluxovaProcessor);

