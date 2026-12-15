/* ============================ RETRAMP ============================
   Los cuatro previos de micro de la casa (banner PREVIOS DE RETRAMP) como
   efecto: UN nodo, UN previo de cada modelo hecho en el constructor —en
   `process()` no se reserva nada— y, alrededor, lo que es del ANFITRIÓN y vale
   igual para los cuatro: el PASO ALTO y la FASE.

       entrada ─► previo (GANANCIA … [NIVEL, VOZ] … SALIDA) ─► paso alto ─► fase

   · MODELO: 0 CLASE A (`PreClaseA`) · 1 DISCRETO (`PreDiscreto`) · 2 VÁLVULA
     (`PreValvula`) · 3 CONSOLA (`PreConsola`). El índice es lo que guarda el
     proyecto: uno nuevo va AL FINAL. GANANCIA y SALIDA se les mandan a los
     cuatro, suenen o no, y NIVEL y VOZ a la VÁLVULA: así el que entra ya
     tiene sus mandos y no hay que ponérselos al cambiar.
   · LATENCIA: `SOBRE4_LAT`, la de los cuatro —todos corren a ×4 con `Sobre`,
     y la VÁLVULA y los otros tres tardan lo mismo, medido— y FIJA: la ficha
     la declara y aquí no hay nada más que retrasar, porque ni el paso alto ni
     la fase retrasan.
   · EL PASO ALTO va DETRÁS del previo, como en el 1073 y en el canal SSL: los
     graves que entran siguen empujando el hierro, y es parte del sonido. Dos
     polos (12 dB/oct), Butterworth, en la forma TPT de Zavalishin —la del paso
     alto de entrada de la VÁLVULA—. Con la frecuencia predeformada cae 3 dB
     EXACTOS en la del conmutador. Encenderlo o apagarlo se funde en
     `RA_RAMPA`, y de una posición a otra el corte se DESLIZA (`RA_PA_TAU`):
     con el estado dentro, cambiar los coeficientes de golpe también mueve la
     salida de golpe. Medido con un seno de 220 Hz a −12 dBFS, el residuo tras
     una muesca a 220 Hz: apagar el de 300 Hz, 0,31 de golpe y 6,5e-4
     fundido; pasar de 50 a 300, 4,8e-3 de golpe y 9,4e-5 deslizado.
   · LA FASE va al FINAL, detrás del previo. Los previos son asimétricos
     —CLASE A y VÁLVULA sobre todo, por su sesgo—, así que invertir la entrada
     no da la salida invertida: cambia de signo lo impar y no lo par. Detrás,
     FASE es la salida de siempre con el signo cambiado, muestra a muestra,
     que es lo que se le pide a un inversor de polaridad. El cambio también se
     funde en `RA_RAMPA`, pasando por cero: de golpe, invertir un tono
     sostenido es un escalón del doble de su amplitud (con el mismo seno, un
     residuo de 0,36 a 0,44; fundido, 9,4e-4).
   · CAMBIAR DE MODELO CON EL TRANSPORTE EN MARCHA: lo de Compress (banner
     COMPRESOR CON CADENA LATERAL). El que entra arranca de cero, como recién
     puesto, y corre `RA_PREVIO` SIN OÍRSE con la señal de verdad —se llena su
     sobremuestreador y se asientan sus acoplos y sus transformadores—; luego
     los dos se funden en línea recta en `RA_FUNDIDO`. Son la misma señal
     pasada por dos previos, en fase y con la misma latencia, así que sumados
     no hacen hueco; la salida se divide por la suma de los pesos, que no pasa
     de uno ni llega a cero. Un cambio a medio fundido, hacia un tercero,
     tampoco hace hueco. Medido (probar_retramp: el seno de 220 Hz con
     GANANCIA +12 y SALIDA −12 y el modelo en un carril, ocho cambios): el
     residuo tras la muesca no pasa de 8,4e-5 —lo que da la VÁLVULA quieta,
     su distorsión— y el nivel no baja más de lo que separa a los dos
     modelos; de golpe, 0,2; sin el previo, 9e-3, porque los primeros
     `SOBRE4_LAT` del que entra salen a cero —su sobremuestreador está
     vacío—. Y el que vuelve da las mismas muestras que uno recién puesto:
     sin el `reset`, 4,3e-4 de diferencia —su hierro y sus acoplos se
     acuerdan de la última vez—; sin el `set` de golpe, 2,5e-4 —una GANANCIA
     tocada mientras no sonaba se desliza desde la vieja—.
   · RED DE SEGURIDAD: la VÁLVULA pide `sano()` una vez por bloque (sus NOTAS);
     los otros tres la llevan dentro. Y el estado del paso alto, lo mismo. */
const RA_PREVIO = 0.03, RA_FUNDIDO = 0.02, RA_RAMPA = 0.01;     // s
const RA_PA_HZ = [0, 50, 80, 160, 300];                         // el conmutador; 0 = sin paso alto
const RA_PA_K = Math.SQRT2;                                     // amortiguamiento, 1/Q: Butterworth
const RA_PA_TAU = 0.003;                                        // s: el corte, de una posición a otra
class RetrAmpProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const sr = sampleRate;
    this.sr = sr;
    this.m = [new PreClaseA(sr), new PreDiscreto(sr), new PreValvula(sr), new PreConsola(sr)];
    this.p = { mod: 0, gan: 0, sal: 0, niv: 0, voz: 0, hp: 0, fase: 0 };
    /* Los mandos con los que nace llegan en las opciones del nodo y no por el
       puerto: un mensaje puede cruzar un bloque tarde, y entonces el nodo
       arrancaría con otro modelo y se fundiría hacia el suyo, o deslizaría
       GANANCIA desde 0 dB. */
    const p0 = o && o.processorOptions ? o.processorOptions.p : null;
    if (p0) for (const k in this.p) { const v = +p0[k]; if (p0[k] != null && Number.isFinite(v)) this.p[k] = v; }
    this.mod = Math.max(0, Math.min(3, Math.round(this.p.mod) || 0));
    this.w = new Float64Array(4); this.w[this.mod] = 1;          // cuánto suena cada uno
    this.previo = 0;                                             // muestras que el entrante corre sin oírse
    this.nPrevio = Math.round(RA_PREVIO * sr);
    this.dW = 1 / Math.round(RA_FUNDIDO * sr);
    this.dR = 1 / Math.round(RA_RAMPA * sr);
    for (const M of this.m) M.set({ gan: this.p.gan, sal: this.p.sal });
    this.m[2].set({ niv: this.p.niv, voz: this.p.voz });
    // el paso alto: los dos integradores de L y de R, el corte y cuánto suena
    this.z = new Float64Array(4);
    this.g = 0; this.gT = 0; this.a1 = 1; this.a2 = 0; this.a3 = 0;
    this.aG = 1 - Math.exp(-1 / (RA_PA_TAU * sr));
    this.pa = 0; this.paT = 0;
    this.pasoAlto(this.p.hp, true);
    // la fase: el signo, y adónde va
    this.sgT = this.p.fase >= 0.5 ? -1 : 1; this.sg = this.sgT;
    this.port.onmessage = e => {
      const m = e.data;
      if (!m || m.t !== 'p' || !(m.k in this.p)) return;
      const k = m.k, v = +m.v;
      if (!Number.isFinite(v)) return;
      this.p[k] = v;
      if (k === 'mod') this.modelo(v);
      else if (k === 'gan' || k === 'sal') { for (const M of this.m) M.set({ [k]: v }); }
      else if (k === 'niv' || k === 'voz') this.m[2].set({ [k]: v });
      else if (k === 'hp') this.pasoAlto(v, false);
      else this.sgT = v >= 0.5 ? -1 : 1;
    };
  }
  /* Un modelo que no suena está parado, y su estado es de la última vez que
     sonó: al volver arranca de cero, como recién puesto, con sus mandos de
     golpe —el primer `set` tras `reset` no se desliza—. */
  modelo(v) {
    const m = Math.max(0, Math.min(3, Math.round(v) || 0));
    if (m === this.mod) return;
    if (this.w[m] === 0) { this.m[m].reset(); this.m[m].set({}); this.previo = this.nPrevio; }
    else this.previo = 0;               // ya estaba sonando: se funde desde donde esté
    this.mod = m;
  }
  /* Desde OFF —el filtro parado y sin estado— o al nacer, el corte se pone de
     golpe; entre dos posiciones, se desliza en `process()`. */
  pasoAlto(v, deGolpe) {
    const f = RA_PA_HZ[Math.max(0, Math.min(RA_PA_HZ.length - 1, Math.round(v) || 0))];
    this.paT = f > 0 ? 1 : 0;
    if (f > 0) {
      this.gT = Math.tan(Math.PI * f / this.sr);
      if (deGolpe || this.pa === 0) this.corte(this.gT);
    }
    if (deGolpe) this.pa = this.paT;
  }
  corte(g) { this.g = g; this.a1 = 1 / (1 + g * (g + RA_PA_K)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  process(inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const inp = inputs[0], n = out[0].length, nc = out.length;
    const iL = inp && inp.length ? inp[0] : null, iR = inp && inp.length ? inp[inp.length > 1 ? 1 : 0] : null;
    const m = this.m, w = this.w, mod = this.mod, M0 = m[mod], z = this.z, dR = this.dR;
    let a1 = this.a1, a2 = this.a2, a3 = this.a3;
    let quieto = this.previo === 0 && w[mod] === 1 && w[0] + w[1] + w[2] + w[3] === 1;
    let val = mod === 2;
    for (let i = 0; i < n; i++) {
      const xL = iL ? iL[i] : 0, xR = iR ? iR[i] : 0;
      let yL, yR;
      if (quieto) { M0.paso(xL, xR); yL = M0.yL; yR = M0.yR; }
      else {
        if (this.previo > 0) this.previo--;
        else {
          for (let k = 0; k < 4; k++) w[k] = k === mod ? Math.min(1, w[k] + this.dW) : Math.max(0, w[k] - this.dW);
          quieto = w[mod] === 1 && w[0] + w[1] + w[2] + w[3] === 1;
        }
        /* Cada modelo que suena —y el que entra, durante su previo— con su
           peso. Con uno solo, la suma es la suya muestra a muestra. */
        let s = 0; yL = 0; yR = 0;
        for (let k = 0; k < 4; k++) {
          if (w[k] === 0 && k !== mod) continue;
          const M = m[k]; M.paso(xL, xR);
          s += w[k]; yL += w[k] * M.yL; yR += w[k] * M.yR;
          if (k === 2) val = true;
        }
        const is = 1 / s;                  // la suma nunca es cero: ver RA_PREVIO
        yL *= is; yR *= is;
      }
      /* PASO ALTO, dos polos TPT por canal: `z` son los dos integradores. */
      if (this.pa > 0 || this.paT > 0) {
        if (this.g !== this.gT) {
          const g = this.g + (this.gT - this.g) * this.aG;
          this.corte(Math.abs(this.gT - g) <= 1e-7 * this.gT ? this.gT : g);
          a1 = this.a1; a2 = this.a2; a3 = this.a3;
        }
        let v3 = yL - z[1], v1 = a1 * z[0] + a2 * v3, v2 = z[1] + a2 * z[0] + a3 * v3;
        z[0] = 2 * v1 - z[0]; z[1] = 2 * v2 - z[1];
        const hL = yL - RA_PA_K * v1 - v2;
        v3 = yR - z[3]; v1 = a1 * z[2] + a2 * v3; v2 = z[3] + a2 * z[2] + a3 * v3;
        z[2] = 2 * v1 - z[2]; z[3] = 2 * v2 - z[3];
        const hR = yR - RA_PA_K * v1 - v2;
        let pa = this.pa;
        if (pa !== this.paT) this.pa = pa = pa < this.paT ? Math.min(1, pa + dR) : Math.max(0, pa - dR);
        if (pa === 1) { yL = hL; yR = hR; }
        else { yL += pa * (hL - yL); yR += pa * (hR - yR); }
      }
      /* FASE, al final: el signo, que al cambiar pasa por cero. */
      let sg = this.sg;
      if (sg !== this.sgT) this.sg = sg = sg < this.sgT ? Math.min(1, sg + 2 * dR) : Math.max(-1, sg - 2 * dR);
      if (sg !== 1) { yL *= sg; yR *= sg; }
      out[0][i] = yL;
      if (nc > 1) out[1][i] = yR;
    }
    if (val) m[2].sano();
    // el paso alto apagado del todo no guarda nada; y un NaN no se queda a vivir en él
    if ((this.pa === 0 && this.paT === 0) || !Number.isFinite(z[0] + z[1] + z[2] + z[3])) z.fill(0);
    return true;
  }
}
registerProcessor('retramp-proc', RetrAmpProcessor);

