/* ============================ MYCRUSH ============================
   Reductor de bits y de frecuencia de muestreo, con el caracter del
   S950. Ese color ya estaba dentro del motor de warping —el algoritmo `s950`
   colorea lo que lee— pero enterrado ahi: no se podia poner sobre un
   instrumento, ni sobre un bus, ni automatizar. Esto es lo mismo, sacado a
   dispositivo y con lo que faltaba.

   LO QUE HACE EL APARATO, en orden, que es el orden de un conversor:
   1. MUESTREA a la frecuencia pedida —retencion de muestra, sin filtro
      delante— y por eso pliega. El plegado ES el efecto: filtrar antes lo
      quitaria y esto dejaria de sonar a sampler de los ochenta.
   2. CUANTIZA a los bits pedidos. El S950 son doce lineales.
   3. FILTRA a la salida. Y aqui hay un dato que cambia el diseno: el S950 no
      lleva un paso bajo cualquiera, lleva un filtro de condensadores
      conmutados de 36 dB por octava que SIGUE a la frecuencia de muestreo, y
      lo que su pantalla llama «ancho de banda» es la frecuencia de muestreo
      dividida entre 2,5 —no entre dos—. A 19,2 kHz de ancho de banda el
      aparato esta muestreando a 48. Por eso el filtro de aqui son SEIS polos
      —tres secciones TPT en cascada, 36 dB/oct— y por eso tiene un modo que
      lo ata a sr/2,5.

   LO QUE SE LE ANADE, dicho a proposito y contado en la guia:
   · DRIVE antes del cuantizador, compensado despues. Empujar la senal contra
     una escalera de pasos fijos cambia CUANTOS pasos usa: con drive alto la
     senal recorre muchos y se cuantiza fina; con drive bajo se queda en tres
     o cuatro y cruje. Compensarlo a la salida lo convierte en un mando de
     grano y no en uno de volumen disfrazado.
   · DITHER, ruido TPDF de un LSB antes de cuantizar. Es lo contrario del
     crujido y por eso esta: sin el, una cola que se apaga no se apaga, se va
     a saltos y luego enmudece de golpe —el escalon de cuantizacion la
     engancha—; con el, se convierte en siseo y la cola baja entera. Un
     bitcrusher sin dither solo sabe hacer una cosa.
   · TRUNCADO ademas de REDONDEO. Redondear reparte el error a los dos lados
     del cero; truncar lo tira siempre hacia abajo, lo que anade una
     componente correlada con la senal —mas aspera, y lo que hacen los
     conversores baratos—.
   · MEZCLA y NIVEL, que el aparato no tiene porque es un sampler y no un
     efecto.
   ========================================================================== */
class MyCrushProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { bits: 12, srate: 26040, drive: 0, dither: 0, qmode: 0,
               cut: 12000, res: 0.5, track: 1, mix: 1, out: 0 };
    this.cnt = [0, 0];            // contador fraccionario del diezmado
    this.hold = [0, 0];           // ultima muestra retenida
    this.ds = new Uint32Array([0x9E3779B9, 0x2545F491]);   // el generador del dither, uno por canal
    this.z = [new Float32Array(6), new Float32Array(6)];   // 3 secciones x 2 estados
    this.port.onmessage = e => {
      const m = e.data || {};
      /* El apreton de manos del render offline: el hilo de audio vacia el
         puerto UNA vez antes del primer cuanto, asi que sin contestar al ping
         los parametros enviados antes de startRendering() se pierden y se
         exporta con los valores por defecto. */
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

    /* Un paso por muestra de salida. Por encima de la frecuencia del motor no
       hay nada que diezmar, asi que se recorta a 1. */
    const paso = Math.min(1, Math.max(p.srate, 20) / sampleRate);
    const nb = Math.max(1, Math.min(16, Math.round(p.bits)));
    /* q son los escalones a cada lado del cero, y a UN bit no hay ninguno: la
       formula da 0 y dividir por el devolvia NaN. Un NaN no se queda en esa
       muestra —entra en el estado del filtro y ahi se queda—, asi que la pista
       enmudecia para siempre y habia que quitar el dispositivo para que el DAW
       volviera a sonar. Un cuantizador de un bit es el SIGNO, dos valores y sin
       zona muerta, que ademas es lo que se espera al pedir un bit. */
    /* El escalon es el natural —2^(nb-1), no uno menos—: con la formula
       anterior el escalon a 2 bits valia el fondo de escala entero y la zona
       muerta de alrededor del cero se comia todo lo que no llegara a −6 dBFS.
       Con el escalon natural esa zona se parte por la mitad a cualquier
       profundidad, sin perder nada: el cero sigue existiendo —un silencio
       sigue siendo silencio, que es lo que un cuantizador de tipo mid-tread
       garantiza y uno mid-riser no— y a 16 bits la diferencia es de un paso
       entre 32768. */
    const q = Math.pow(2, nb - 1);
    const unBit = nb < 2;
    const trunc = p.qmode > 0.5;
    const g = Math.pow(10, Math.max(-24, Math.min(24, p.drive)) / 20);
    /* El ruido de dither se mide en pasos de cuantizacion, no en dB: un LSB
       es lo que hace falta para que el error deje de estar correlado con la
       senal, y mas que eso es solo ruido. */
    const dth = Math.max(0, Math.min(1, p.dither)) / Math.max(1, q);

    /* El filtro: seis polos. Con el modo atado, el corte no puede pasar de
       sr/2,5 —la regla del propio S950— y el mando lo baja desde ahi. */
    const techo = p.track > 0.5 ? Math.max(p.srate, 20) / 2.5 : sampleRate * 0.49;
    const fc = Math.max(40, Math.min(Math.min(p.cut, techo), sampleRate * 0.49));
    const gg = Math.tan(Math.PI * fc / sampleRate);
    /* La resonancia se aplica SOLO a la primera seccion. Repartida por las
       tres, un mismo valor de mando daria un pico tres veces mas alto y el
       mando dejaria de significar lo mismo que en los demas filtros.
       `k` es el AMORTIGUAMIENTO, o sea 1/Q —la misma convencion que el filtro
       del motor de warping y que Surgeon—, asi que BAJA al subir el mando: a 0
       vale 1,4142 y las tres secciones son Butterworth; a tope vale 0,26, que
       es un Q de casi cuatro. Estaba escrito al reves y medido daba 9 dB MENOS
       en el corte al subir la resonancia. */
    const k0 = Math.max(0.26, 1.4142 - Math.max(0, Math.min(1, p.res)) * 1.15);
    const kB = 1.4142;
    if (!this.cA) this.cA = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];   // una vez, no por bloque
    const a1 = this.cA[0], a2 = this.cA[1], a3 = this.cA[2];
    for (let sct = 0; sct < 3; sct++) {
      const k = sct === 0 ? k0 : kB;
      const d = 1 / (1 + gg * (gg + k));
      a1[sct] = d; a2[sct] = gg * d; a3[sct] = gg * gg * d;
    }
    const mix = Math.max(0, Math.min(1, p.mix));
    const lvl = Math.pow(10, Math.max(-24, Math.min(12, p.out)) / 20);

    for (let c = 0; c < 2; c++) {
      const src = c ? iR : iL, dst = c ? R : L;
      const z = this.z[c];
      let ds = this.ds[c];
      for (let i = 0; i < n; i++) {
        const x = src[i];
        // 1 · retencion de muestra
        this.cnt[c] += paso;
        if (this.cnt[c] >= 1) { this.cnt[c] -= 1; this.hold[c] = x; }
        let y = this.hold[c] * g;
        // 2 · dither y cuantizacion
        /* El dither, con un generador por canal y semilla fija (29-nov-2026,
           fase 1 del motor nativo): con `Math.random()` —uno para todo el
           worklet— el reparto de números entre canales dependía del tamaño
           del bloque, y dos exportaciones no daban el mismo ruido. Mismo
           ruido triangular de un escalón, ahora repetible. */
        if (dth > 0) {
          ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0; const u1 = ds / 4294967296;
          ds ^= ds << 13; ds ^= ds >>> 17; ds ^= ds << 5; ds >>>= 0;
          y += (u1 + ds / 4294967296 - 1) * dth;
        }
        y = Math.max(-1, Math.min(1, y));
        /* A un bit, REDONDEO y TRUNCADO dan lo mismo: no hay error que repartir
           a un lado o al otro, solo signo. */
        if (unBit) y = y >= 0 ? 1 : -1;
        else { y *= q; y = (trunc ? Math.floor(y) : Math.round(y)) / q; }
        y /= g;                                   // compensacion del drive
        // 3 · seis polos
        for (let sct = 0; sct < 3; sct++) {
          const lo = sct * 2;
          const ic1 = z[lo], ic2 = z[lo + 1];
          const v3 = y - ic2;
          const v1 = a1[sct] * ic1 + a2[sct] * v3;
          const v2 = ic2 + a2[sct] * ic1 + a3[sct] * v3;
          z[lo] = 2 * v1 - ic1; z[lo + 1] = 2 * v2 - ic2;
          y = v2;
        }
        dst[i] = (x * (1 - mix) + y * mix) * lvl;
      }
      this.ds[c] = ds;
      /* El estado de un filtro recursivo es memoria: un solo NaN que entre
         —por la entrada, por un parametro imposible— se multiplica consigo
         mismo bloque tras bloque y la pista no vuelve a sonar hasta que se
         reconstruye la cadena. Comprobarlo UNA vez por bloque y por canal no
         cuesta nada y lo cura. */
      let malo = !Number.isFinite(this.hold[c]) || !Number.isFinite(this.cnt[c]);
      for (let k = 0; !malo && k < 6; k++) if (!Number.isFinite(z[k])) malo = 1;
      if (malo) { z.fill(0); this.hold[c] = 0; this.cnt[c] = 0; }
    }
    return true;
  }
}
registerProcessor('mycrush-proc', MyCrushProcessor);

