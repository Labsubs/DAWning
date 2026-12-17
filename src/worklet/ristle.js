/* ============================================================================
   RISTLE · un LFO que muerde el VCA y el filtro
   Recreacion del Gristleizer: circuito de Roy Gwinn publicado en Practical
   Electronics en julio de 1975, que Chris Carter monto y modifico para
   Throbbing Gristle —saco a panel un trimmer de bias que iba por dentro—.

   La arquitectura es simple: un LFO con cuatro formas modulando un VCA o un
   filtro, con distorsion en la misma etapa. El caracter no esta ahi; esta en
   tres rarezas del circuito, y son las tres que se han modelado.

   1. EL LFO LLEGA A RANGO DE AUDIO. El original va de un ciclo cada 70
      segundos a unos 115 Hz. Por debajo es tremolo; cruzando hacia arriba se
      vuelve modulacion en anillo y el sonido se rompe. ESE CRUCE ES EL EFECTO,
      asi que aqui la velocidad llega a 140 Hz y no a los 20 de un LFO normal.
      Lo que se paga: la sierra y la cuadrada a esas velocidades generan bandas
      laterales infinitas. Van limitadas en banda con PolyBLEP, que es lo que
      hace que suene sucio de la manera correcta y no de la otra.

   2. EL BIAS. El mando que saco Carter. Es un desplazamiento de continua
      DENTRO de la no linealidad, no un offset a la salida: por eso la
      distorsion se vuelve asimetrica y aparecen armonicos PARES. Un tanh
      simetrico no suena a esto. La continua que introduce se compensa restando
      tanh(bias) y, detras, un bloqueador de continua, porque la asimetria
      depende de la senal y el termino fijo no la cancela entera.

   3. EL FILTRO NO TIENE RESONANCIA AJUSTABLE. Es fija, y empujando la senal
      aparecen DOS picos que se comportan como un filtro de vocal. Aqui son dos
      pasa-banda en paralelo, el segundo a 2,4 veces la frecuencia del primero,
      con Q fija y sin mando. Es un MODELO del comportamiento descrito, no una
      copia del circuito: no hay con que compararlo y conviene decirlo.

   EL ORDEN IMPORTA: filtro -> VCA -> no linealidad. La distorsion va DESPUES
   del VCA a proposito, porque en el circuito viven en la misma etapa: cuando
   el LFO abre, la senal entra mas caliente y distorsiona mas. Poniendola antes,
   el tremolo se limitaria a subir y bajar algo que ya estaba distorsionado, que
   es justo lo que el aparato no hace.

   Con la profundidad a cero, el drive a cero y el destino en VCA, no toca ni
   una muestra: la regla de la casa es que insertar algo y no tocar nada no
   cambia el sonido.
   ========================================================================== */
/* Residuo de PolyBLEP para el salto de una rampa en t=0. */
function rsBlep(t, dt) {
  if (dt <= 0 || dt >= 0.5) return 0;
  if (t < dt) { const x = t / dt; return x + x - x * x - 1; }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; }
  return 0;
}
/* Sesga la fase: es lo que deforma cada onda sin cambiar de forma. */
function rsSesga(x, s) {
  const k = s < 0.02 ? 0.02 : s > 0.98 ? 0.98 : s;
  return x < k ? 0.5 * x / k : 0.5 + 0.5 * (x - k) / (1 - k);
}

class RistleProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { sync: 0, rate: 5, div: 2, forma: 1, shape: 0.5, depth: 0,
               dest: 0, freq: 900, drive: 0, bias: 0, mix: 1, nivel: 0, bpm: 120 };
    this.f = 0;                        // fase del LFO, 0..1
    this.ic1 = new Float64Array(4);    // dos pasa-banda por canal
    this.ic2 = new Float64Array(4);
    this.dcx = new Float64Array(2);    // bloqueador de continua
    this.dcy = new Float64Array(2);
    /* La no linealidad, a ×8. Con el drive a cero no se paga: la señal va por
       `dRet`, que retrasa lo mismo, y el seco de la mezcla por `sRet`. */
    this.sobre = [new Sobre(8), new Sobre(8)];
    this.b8 = new Float32Array(8);
    this.dOn = false;
    this.dRet = [new WpRetardo(SOBRE8_LAT), new WpRetardo(SOBRE8_LAT)];
    this.sRet = [new WpRetardo(SOBRE8_LAT), new WpRetardo(SOBRE8_LAT)];
    /* Contestar al ping no es opcional: el motor espera el pong antes de
       arrancar un render offline, y un procesador que no contesta obliga a
       esperar el plazo entero y se arriesga a empezar sin sus parametros. */
    this.port.onmessage = e => {
      const m = e.data || {};
      if (m.t === 'p') this.p[m.k] = +m.v;
    };
  }
  /* Las cuatro ondas, cada una con su lectura del mando Shape:
     seno y triangulo lo usan como sesgo, la sierra como curvatura y la
     cuadrada como anchura de pulso. Cuatro formas, cuatro cosas utiles. */
  onda(x, dt) {
    const p = this.p, forma = Math.round(p.forma), s = p.shape;
    if (forma === 0) return Math.sin(2 * Math.PI * rsSesga(x, s));
    if (forma === 1) { const y = rsSesga(x, s); return 1 - 4 * Math.abs(y - 0.5); }
    if (forma === 2) {
      const r = 2 * x - 1 - rsBlep(x, dt);
      const c = (s - 0.5) * 1.6;
      if (c === 0) return r;
      /* La curva se aplica DESPUES de limitar en banda, asi que la correccion
         deja de ser exacta. Se prefiere eso a no tener curva: el error es
         pequeno comparado con el salto que ya se ha corregido. */
      const a = r < 0 ? -r : r;
      return (r < 0 ? -1 : 1) * Math.pow(a, 1 + c);
    }
    const d = s < 0.05 ? 0.05 : s > 0.95 ? 0.95 : s;
    let xd = x - d; if (xd < 0) xd += 1;
    // la cuadrada es la resta de dos rampas, y cada una lleva su PolyBLEP
    const s1 = 2 * x - 1 - rsBlep(x, dt);
    const s2 = 2 * xd - 1 - rsBlep(xd, dt);
    return s1 - s2 - (2 * d - 1);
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
    const dt = hz / sampleRate;
    const dest = Math.round(p.dest);
    const conVca = dest === 0 || dest === 2;
    const conFil = dest === 1 || dest === 2;
    const depth = p.depth, mix = p.mix, dr = p.drive;
    const D = 1 + dr * 11, b = p.bias * 0.8;
    const tb = Math.tanh(b), norm = 1 / Math.tanh(D);
    const gOut = Math.pow(10, p.nivel / 20);
    const nyq = sampleRate * 0.45;
    const Q1 = 3.2, Q2 = 5.0, RAZON = 2.4;
    let a1 = 0, a2 = 0, a3 = 0, c1 = 0, c2 = 0, c3 = 0;

    for (let i = 0; i < n; i++) {
      const w = this.onda(this.f, dt);
      this.f += dt; if (this.f >= 1) this.f -= 1;
      // VCA: con profundidad 0 la ganancia es 1 y no se toca nada
      const g = conVca ? 1 - depth * (1 - (w + 1) * 0.5) : 1;

      /* Los coeficientes se recalculan cada 16 muestras y no en cada una: son
         dos tangentes por filtro y por canal, y un LFO no se mueve tan rapido
         como para que se note. Es la diferencia entre un efecto que se puede
         poner en ocho pistas y uno que no. */
      if ((i & 15) === 0) {
        let f = p.freq;
        if (conFil) f *= Math.pow(2, w * depth * 2.2);      // ±2,2 octavas
        f = f < 30 ? 30 : f > nyq ? nyq : f;
        const g1 = Math.tan(Math.PI * f / sampleRate), k1 = 1 / Q1;
        a1 = 1 / (1 + g1 * (g1 + k1)); a2 = g1 * a1; a3 = g1 * a2;
        const f2 = Math.min(f * RAZON, nyq);
        const g2 = Math.tan(Math.PI * f2 / sampleRate), k2 = 1 / Q2;
        c1 = 1 / (1 + g2 * (g2 + k2)); c2 = g2 * c1; c3 = g2 * c2;
      }

      for (let c = 0; c < 2; c++) {
        const src = c ? iR : iL;
        const seco = src[i];
        let x = seco;
        if (conFil) {
          const j = c * 2, j2 = j + 1;
          let v3 = x - this.ic2[j];
          const v1 = a1 * this.ic1[j] + a2 * v3;
          const v2 = this.ic2[j] + a2 * this.ic1[j] + a3 * v3;
          this.ic1[j] = 2 * v1 - this.ic1[j]; this.ic2[j] = 2 * v2 - this.ic2[j];
          v3 = x - this.ic2[j2];
          const u1 = c1 * this.ic1[j2] + c2 * v3;
          const u2 = this.ic2[j2] + c2 * this.ic1[j2] + c3 * v3;
          this.ic1[j2] = 2 * u1 - this.ic1[j2]; this.ic2[j2] = 2 * u2 - this.ic2[j2];
          // los dos picos, el segundo algo por debajo del primero
          x = v1 * 0.9 + u1 * 0.55;
        }
        x *= g;
        /* LA CURVA, A ×8. Con el drive a fondo aliasaba a −15 dB de la señal
           con una nota a 7,3 kHz. Con el drive a cero, la línea: mismo
           retraso y nada que pagar. */
        const xd = this.dRet[c].process(x);        // la línea sigue al día
        if (dr > 1e-4) {
          if (!this.dOn) { this.dOn = true; this.sobre[0].limpiar(); this.sobre[1].limpiar(); }
          const b8 = this.b8;
          this.sobre[c].sube(x, b8);
          for (let k = 0; k < 8; k++) {
            const u = b8[k];
            b8[k] = u + dr * ((tanhR(u * D + b) - tb) * norm - u);
          }
          x = this.sobre[c].baja(b8);
          const yd = x - this.dcx[c] + 0.9995 * this.dcy[c];
          this.dcx[c] = x; this.dcy[c] = yd; x = yd;
        } else { if (c === 1) this.dOn = false; x = xd; }
        const v = (this.sRet[c].process(seco) * (1 - mix) + x * mix) * gOut;
        if (c) R[i] = v; else L[i] = v;
      }
    }
    return true;
  }
}
registerProcessor('ristle-proc', RistleProcessor);

