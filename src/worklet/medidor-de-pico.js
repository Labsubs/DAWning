/* ============================================================================
   Medidor de pico
   El medidor leía el AnalyserNode una vez por fotograma con una ventana de 512
   muestras. A 48 kHz un fotograma de 60 Hz son 800 muestras: un 35 % del audio
   no lo miraba NADIE, y con la pestaña de fondo —donde el navegador baja a un
   fotograma por segundo— se le escapaba el 99 %. Un medidor de pico que se deja
   picos es exactamente lo que no puede pasar.
   Aquí el pico se calcula donde está el audio: en el hilo de audio, muestra a
   muestra, sobre TODAS. El nodo acumula el máximo por canal y lo publica unas
   cuarenta veces por segundo; el hilo principal se queda con el mayor de lo que
   le llegue entre dos repintados, así que el fotograma que tarde no pierde
   nada. De paso, el hilo principal deja de copiar y recorrer 512 muestras por
   canal y por pista en cada fotograma.
   ========================================================================== */
class PicoProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.pk = new Float32Array(2);
    this.n = 0;
    /* Se publica a 60 por segundo, el ritmo de un repintado: menos, y hay
       fotogramas a los que no les llega ningún mensaje y la barra parpadea. */
    this.cada = Math.max(128, Math.round(sampleRate / 60));
  }
  process(inputs) {
    const i = inputs[0];
    if (i && i.length) {
      const nc = i.length < 2 ? 1 : 2;
      for (let c = 0; c < nc; c++) {
        const d = i[c]; if (!d) continue;
        let p = this.pk[c];
        for (let k = 0; k < d.length; k++) { const a = d[k] < 0 ? -d[k] : d[k]; if (a > p) p = a; }
        this.pk[c] = p;
      }
      if (nc === 1) this.pk[1] = this.pk[0];
      this.n += i[0].length;
    } else {
      this.n += 128;
    }
    if (this.n >= this.cada) {
      this.n = 0;
      /* Se reutiliza el mismo array: postMessage lo clona, así que no hace
         falta uno nuevo por mensaje —y en el hilo de audio no se reserva. */
      this.port.postMessage(this.pk);
      this.pk[0] = 0; this.pk[1] = 0;
    }
    return true;
  }
}
registerProcessor('pico-proc', PicoProcessor);

/* ============================================================================
   LOUDIX · el medidor de sonoridad de la BS.1770 / EBU R128
   Aquí vive sólo lo que hay que hacer muestra a muestra: el FILTRO K —el
   estante de +4 dB en los agudos y el paso alto «RLB»— por canal, la energía
   de cada tramo de 100 ms (la suma de las medias cuadráticas de los dos
   canales, con peso 1) y el PICO REAL del tramo. Cada 100 ms se manda eso al
   hilo principal y nada más: la momentánea, la de corto plazo, la integrada
   con sus dos puertas y el LRA se calculan allí (`LufsMedidor`), porque la
   medida tiene que sobrevivir a `E.rebuild()` —que tira este nodo y crea otro
   cada vez que se toca la cadena— y un histograma que viviera aquí dentro se
   perdería en cada reconstrucción.

   Los coeficientes del filtro salen de `lufsCoefs(sr)`, del bloque compartido
   —la misma cuenta que usan libebur128 y pyloudnorm, que reproduce la tabla
   de la norma a 48 kHz y vale para cualquier frecuencia—; se inyecta.

   EL PICO REAL se busca sobremuestreando ×4 —×2 a 88,2 y 96 kHz, ×1 por
   encima— con un sinc de 12 muestras por fase y ventana de Kaiser (β = 6):
   las fases 1..L−1 se calculan y la fase 0 es la muestra misma, así que el
   pico real nunca sale por debajo del pico de muestra. La norma no fija el
   filtro, fija lo que tiene que medir; `probar_loudix` lo mide con el seno
   a fs/4 desfasado 45°, cuyo pico real está 3 dB por encima de sus muestras.
   Con doce, lo de encima de 18 kHz se queda corto: en una mezcla muy limitada
   el pico sale hasta medio dB bajo. `processorOptions.fino` pide más —DUSKing,
   cuarenta y ocho por fase—; sin él, doce y la cuenta de siempre.

   Nada se aloja en `process()`: el mensaje es siempre el mismo Float64Array
   —postMessage lo clona—.
   ========================================================================== */
function lufsI0(x) {
  let s = 1, t = 1;
  for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; if (t < 1e-12 * s) break; }
  return s;
}
class LufsProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.k = lufsCoefs(sampleRate);
    this.z = new Float64Array(8);          // cuatro estados del filtro K por canal
    this.nb = Math.max(1, Math.round(sampleRate * 0.1));
    this.n = 0; this.tp = 0;
    /* La energía del tramo, una suma por canal que sigue de bloque en bloque
       (5-dic-2026, fase 6 del Mac). Era una suma por trozo de bloque que se
       añadía a la del tramo: con otro tamaño de bloque las sumas parciales
       caían en otro sitio y la medida cambiaba en la cifra 16. Ahora cada
       muestra se suma en el mismo orden con cualquier bloque. */
    this.accC = new Float64Array(2);
    const L = sampleRate >= 176400 ? 1 : sampleRate >= 88200 ? 2 : 4;
    this.L = L;
    /* El interpolador: T·L + 1 coeficientes —T, doce de fábrica— con el centro
       en la mitad. Las fases 1..L−1 son `fase[p][k] = h[p + L·k]`, T cada una. */
    const T = this.T = (o && o.processorOptions && o.processorOptions.fino) || 12;
    const N = T * L + 1, c = T / 2 * L, beta = 6, i0b = lufsI0(beta);
    const h = new Float64Array(N);
    for (let n = 0; n < N; n++) {
      const x = (n - c) / L;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const r = 2 * n / (N - 1) - 1;
      h[n] = sinc * lufsI0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0b;
    }
    this.fase = [];
    for (let p = 1; p < L; p++) {
      const f = new Float64Array(T);
      for (let k = 0; k < T; k++) f[k] = h[p + L * k];
      this.fase.push(f);
    }
    const R = T > 16 ? 64 : 16; this.mas = R - 1;
    this.buf = [new Float64Array(R), new Float64Array(R)];     // las últimas muestras, para el interpolador
    this.pos = [0, 0];
    this.msg = new Float64Array(2);
  }
  /* Un canal entre [a, b): filtro K a la energía y pico real al pico. */
  canal(ch, d, a, b) {
    const k = this.k, z = this.z, o = ch * 4;
    let z0 = z[o], z1 = z[o + 1], z2 = z[o + 2], z3 = z[o + 3];
    const b0 = k[0], b1 = k[1], b2 = k[2], a1 = k[3], a2 = k[4];
    const c0 = k[5], c1 = k[6], c2 = k[7], d1 = k[8], d2 = k[9];
    const buf = this.buf[ch], fase = this.fase, nf = fase.length, T = this.T, mas = this.mas;
    let pos = this.pos[ch], acc = this.accC[ch], tp = this.tp;
    for (let i = a; i < b; i++) {
      const x = d ? d[i] : 0;
      // filtro K: dos biquads en forma directa II traspuesta
      const y1 = b0 * x + z0; z0 = b1 * x - a1 * y1 + z1; z1 = b2 * x - a2 * y1;
      const y2 = c0 * y1 + z2; z2 = c1 * y1 - d1 * y2 + z3; z3 = c2 * y1 - d2 * y2;
      acc += y2 * y2;
      // pico real
      pos = (pos + 1) & mas; buf[pos] = x;
      const ax = x < 0 ? -x : x; if (ax > tp) tp = ax;
      for (let p = 0; p < nf; p++) {
        const f = fase[p];
        let y = 0;
        for (let q = 0; q < T; q++) y += f[q] * buf[(pos - q) & mas];
        if (y < 0) y = -y;
        if (y > tp) tp = y;
      }
    }
    z[o] = z0; z[o + 1] = z1; z[o + 2] = z2; z[o + 3] = z3;
    this.pos[ch] = pos; this.tp = tp; this.accC[ch] = acc;
  }
  process(inputs) {
    const inp = inputs[0], N = 128;
    const dl = inp && inp.length ? inp[0] : null;
    const dr = inp && inp.length ? (inp[1] || inp[0]) : null;
    const len = dl ? dl.length : N;
    let a = 0;
    while (a < len) {
      const b = Math.min(len, a + (this.nb - this.n));
      this.canal(0, dl, a, b); this.canal(1, dr, a, b);
      this.n += b - a;
      if (this.n >= this.nb) {
        this.msg[0] = (this.accC[0] + this.accC[1]) / this.nb; this.msg[1] = this.tp;
        this.port.postMessage(this.msg);
        this.n = 0; this.accC[0] = 0; this.accC[1] = 0; this.tp = 0;
      }
      a = b;
    }
    return true;
  }
}
registerProcessor('lufs-proc', LufsProcessor);

