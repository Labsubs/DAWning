/* ============================================================================
   RESONIX · banco de seis peines afinados
   Seis lineas de retardo realimentadas, cada una afinada a una NOTA. Lo que
   entra las excita y lo que sale es esa senal tocando un acorde: un bombo
   contra un Resonix afinado en La menor da un La menor.

   EL DECAIMIENTO ES UN TIEMPO, NO UN TANTO POR CIENTO. Es la decision que mas
   se nota al usarlo. Un peine con la realimentacion FIJA se apaga antes en las
   notas agudas —la senal da mas vueltas por segundo, asi que la multiplica mas
   veces— y el banco suena desequilibrado: los graves zumban y los agudos ni se
   oyen. Aqui la realimentacion se CALCULA para que el T60 sea el mismo en las
   seis: `g = 10^(-3 * L / (T60 * sr))`, con `L` el largo del lazo en muestras.
   La banda de 100 Hz y la de 800 tardan lo mismo en apagarse.

   RETARDO FRACCIONARIO CON ALLPASS, NO LINEAL. Una linea de retardo solo sabe
   de muestras enteras, y a 48 kHz la diferencia entre 440 Hz y 441 es media
   muestra. La interpolacion lineal cubre el trozo que falta pero es ademas un
   filtro de agudos cuyo corte cambia con la parte fraccionaria: el peine
   pierde brillo en unas notas y no en otras. Un allpass de primer orden
   retrasa sin tocar la magnitud.

   Y EL PASO BAJO DEL LAZO TAMBIEN RETRASA, que es la trampa clasica de un
   Karplus-Strong. Un polo con coeficiente `a` retrasa `a/(1-a)` muestras: con
   la amortiguacion a fondo son tres muestras, y tres muestras de mas en un
   lazo de 109 —un La 440— son casi tres por ciento de error, o sea medio
   semitono. Se le RESTAN al largo antes de repartirlo entre la parte entera y
   el allpass, y por eso el coeficiente esta topado en 0,75: por encima, lo que
   habria que restar es mas de lo que mide el lazo de las bandas agudas.

   CUERDA Y TUBO son la MISMA linea con el signo cambiado. Con realimentacion
   positiva el peine resuena en TODOS los armonicos de su frecuencia, que es
   una cuerda sujeta por los dos extremos. Con signo negativo se cancelan los
   pares y quedan los impares, que es un tubo tapado por un lado —un
   clarinete—, y con el mismo lazo sonaria una octava mas abajo: por eso en
   TUBO el lazo mide la MITAD, para que la nota siga siendo la que dice el
   panel. No es un segundo algoritmo: es un menos y un medio.
   ========================================================================== */
const RSX_NB = 6;                                  // seis bandas
const RSX_TAM = 4096;                              // 4096 muestras = 11,7 Hz a 48 kHz
const RSX_OFF = -35;                               // por debajo de esto, banda apagada
const RSX_AMAX = 0.75;                             // tope del polo del lazo
/* La ganancia y el intervalo de cada banda se leen en el bucle de un array
   plano (`this.gb`, `this.ib`), puesto al día con cada mensaje. Leerlos como
   `P['g' + (i + 1)]` creaba dos cadenas por banda y por muestra, y la lectura
   con clave variable copia cada número en el montón: basura para el
   recolector en el hilo de audio (29-nov-2026). */

class ResonixProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { nota: 48, fino: 0, modo: 0, dec: 1.2, amort: 40, ancho: 0, mix: 0.5, out: 0 };
    for (let i = 1; i <= RSX_NB; i++) {
      this.p['i' + i] = [0, 7, 12, 19, 24, 28][i - 1];
      this.p['g' + i] = [0, -3, -5, -7, -9, -12][i - 1];
    }
    this.gb = new Float64Array(RSX_NB); this.ib = new Float64Array(RSX_NB); this.bandas();
    /* Una linea por banda y por canal: 6 x 2 x 4096 flotantes son 196 KB por
       instancia. Se reservan del tamano maximo y no se redimensionan al
       afinar: cambiar de nota no puede costar una reserva de memoria en el
       hilo de audio. */
    this.d = [];
    for (let i = 0; i < RSX_NB; i++) this.d.push({
      w: 0, viva: false,
      ap: [0, 0], apY: [0, 0], lp: [0, 0], hx: [0, 0], hy: [0, 0],
      buf: [new Float32Array(RSX_TAM), new Float32Array(RSX_TAM)]
    });
    this.port.onmessage = e => {
      const m = e.data; if (!m) return;
      if (m.t === 'p') { this.p[m.k] = +m.v; this.bandas(); }
    };
  }
  bandas() { for (let i = 0; i < RSX_NB; i++) { this.gb[i] = this.p['g' + (i + 1)]; this.ib[i] = this.p['i' + (i + 1)]; } }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length;
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    const sr = sampleRate, P = this.p, D = this.d, GB = this.gb, IB = this.ib;
    const in1 = inp[Math.min(1, inp.length - 1)] || inp[0];
    const mix = Math.max(0, Math.min(1, P.mix));
    const og = Math.pow(10, (P.out || 0) / 20);
    const tubo = P.modo > 0.5;
    /* T60 en segundos, con suelo: por debajo de 20 ms el lazo no llega a dar
       una vuelta entera en las bandas graves y lo que se oye es un clic. */
    const t60 = Math.max(0.02, P.dec);
    /* La amortiguacion es un paso bajo de un polo DENTRO del lazo, o sea que se
       aplica una vez por vuelta: es lo que hace que una cuerda pierda los
       agudos antes que el fundamental, y sin eso un peine suena a lata. */
    const aLp = Math.max(0, Math.min(100, P.amort)) / 100 * RSX_AMAX;
    const pd = aLp / (1 - aLp);                    // lo que retrasa ese polo
    /* ANCHO: los dos canales se afinan un pelo distinto —hasta un octavo de
       tono— y de ahi sale el batido que ensancha. No es un retardo entre
       canales: eso seria un Haas, y un Haas se colapsa al pasar a mono. */
    const anc = Math.max(0, Math.min(100, P.ancho)) / 100 * 0.125;
    const f0 = 440 * Math.pow(2, (P.nota - 69 + (P.fino || 0) / 100) / 12);
    /* LA CONTINUA EN CUERDA (11-oct-2026). Un peine con realimentación
       POSITIVA resuena también a 0 Hz: la continua da la vuelta sumándose y
       sale multiplicada por 1/(1 − g), hasta ×2000 con el lazo al tope. Medido,
       un desplazamiento de 0,01 a la entrada salía a casi 6 de la salida. En
       TUBO no pasa —el signo negativo pone un cero en la continua—. Aquí se mete
       un paso alto de un polo a 5 Hz DENTRO del lazo, que deja la ganancia de
       la continua en 1, y se le descuenta al largo lo que adelanta en la nota
       (su fase, atan(5/f)), o una cuerda grave subiría unos cents. */
    const aHp = 1 / (1 + 2 * Math.PI * 5 / sr);

    for (let j = 0; j < n; j++) {
      const x0 = inp[0][j] || 0;
      const x1 = nc > 1 ? (in1[j] || 0) : x0;
      let y0 = 0, y1 = 0;
      for (let i = 0; i < RSX_NB; i++) {
        const b = D[i], gDb = GB[i];
        if (gDb <= RSX_OFF) {
          /* Una banda apagada se LIMPIA una vez, no en cada muestra: si se
             dejara lo que tenia dentro, volver a encenderla soltaria de golpe
             lo que estaba sonando cuando se apago. */
          if (b.viva) {
            b.buf[0].fill(0); b.buf[1].fill(0);
            b.ap[0] = b.ap[1] = b.apY[0] = b.apY[1] = b.lp[0] = b.lp[1] = 0;
            b.hx[0] = b.hx[1] = b.hy[0] = b.hy[1] = 0;
            b.viva = false;
          }
          continue;
        }
        b.viva = true;
        const gan = Math.pow(10, gDb / 20);
        const f = f0 * Math.pow(2, IB[i] / 12);
        const nCh = nc > 1 ? 2 : 1;
        for (let c = 0; c < nCh; c++) {
          const fc = f * Math.pow(2, (c ? anc : -anc) / 12);
          /* El largo del lazo, ya descontado lo que retrasa el paso bajo. En
             TUBO mide la mitad, porque el signo negativo lo baja una octava. */
          let L = sr / Math.max(20, fc) * (tubo ? 0.5 : 1) - pd
            + (tubo ? 0 : sr * Math.atan(5 / Math.max(20, fc)) / (2 * Math.PI * Math.max(20, fc)));
          if (L > RSX_TAM - 4) L = RSX_TAM - 4;
          if (L < 2.5) L = 2.5;
          /* El allpass va mejor con la parte fraccionaria cerca de 1 que cerca
             de 0 —en 0 el polo se acerca al borde y el filtro repica—, asi que
             se le quita una muestra entera al retardo y se le da a el. */
          let ent = Math.floor(L) - 1, fr = L - ent;
          if (ent < 1) { ent = 1; fr = L - 1; }
          const cAp = (1 - fr) / (1 + fr);
          let g = Math.pow(10, -3 * L / (t60 * sr));
          if (g > 0.9995) g = 0.9995;              // el lazo no puede crecer
          const buf = b.buf[c];
          const rd = buf[(b.w - ent + RSX_TAM * 2) % RSX_TAM];
          /* Allpass de primer orden: `y = c*x + x⁻¹ − c*y⁻¹`. */
          const yAp = cAp * rd + b.ap[c] - cAp * b.apY[c];
          b.ap[c] = rd; b.apY[c] = yAp;
          const yLp = b.lp[c] = b.lp[c] + (yAp - b.lp[c]) * (1 - aLp);
          let yLz = yLp;
          if (!tubo) { yLz = aHp * (b.hy[c] + yLp - b.hx[c]); b.hx[c] = yLp; b.hy[c] = yLz; }
          buf[b.w] = (c ? x1 : x0) + (tubo ? -g : g) * yLz;
          if (c) y1 += yLp * gan; else y0 += yLp * gan;
        }
        if (nCh < 2) y1 = y0;
        b.w = (b.w + 1) % RSX_TAM;
      }
      out[0][j] = x0 + (y0 * og - x0) * mix;
      if (nc > 1) out[1][j] = x1 + (y1 * og - x1) * mix;
    }
    return true;
  }
}
registerProcessor('resonix-proc', ResonixProcessor);

