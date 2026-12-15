/* ============================================================================
   LIMITADOR · brickwall con look-ahead
   El anterior era un DynamicsCompressor a ratio 20 con el umbral puesto un dB
   por debajo del techo, y un nodo de compensación que era código muerto:
   `Math.min(0, -v*0.1)` con el techo en [−12, 0] daba siempre 0 dB. Medido con
   un seno a +6 dBFS, dejaba pasar +0,12 dBFS con el techo de fábrica (−0,3) y
   se iba 7,9 dB por encima con el techo a −12. Un ratio 20 no es un brickwall:
   por definición deja pasar 1/20 de lo que sobra, y el ataque de 0,5 ms llega
   tarde a cualquier transitorio.
   Aquí el audio se retrasa el tiempo de look-ahead y la ganancia se calcula
   sobre la señal SIN retrasar, con una rampa de bajada que dura exactamente ese
   adelanto: cuando el pico llega a la salida, la reducción ya está puesta. La
   liberación es de dos etapas —una rápida para transitorios sueltos y una lenta
   para pasajes sostenidos, tomando la que menos reduzca— para no bombear.
   Y al final hay un recorte duro al techo: el look-ahead hace el trabajo
   musical, el recorte garantiza el contrato. Con el look-ahead puesto casi
   nunca llega a actuar, así que no distorsiona.
   ========================================================================== */
class LimProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.p = { ceil: -0.3, gain: 0, la: 5, rel: 120 };
    this.sr = sampleRate;
    this.N = 0;
    this.reconstruir();
    this.g = 1; this.env2 = 1;
    this.grEnv = 0; this.cuenta = 0;
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t === 'p') { this.p[m.k] = +m.v; if (m.k === 'la') this.reconstruir(); }
    };
  }
  reconstruir() {
    /* La misma cuenta que usa el motor para compensar: ver `limMuestras`. */
    const n = limMuestras(this.p.la, this.sr);
    if (n === this.N) return;
    this.N = n;
    this.dl = [new Float32Array(n), new Float32Array(n)];   // línea de retardo
    this.tg = new Float32Array(n);                          // ganancia objetivo por muestra
    /* N+1, y no N: en la cola caben las N muestras de la ventana —basta con
       que `obj` venga bajando y no se descarte ninguna— y encima hay que
       poder escribir la de ahora antes de desalojar las viejas. Con N justos
       esa escritura se iba fuera del array. */
    this.dq = new Int32Array(n + 1);                        // cola monótona: índices
    this.qa = 0; this.qb = 0;                               // cabeza y cola
    this.w = 0; this.k = 0;                                 // escritura y contador absoluto
    this.tg.fill(1);
  }
  process(inputs, outputs) {
    const inp = inputs[0], out = outputs[0];
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    const n = out[0].length, nc = out.length, N = this.N;
    const techo = Math.pow(10, this.p.ceil / 20);
    const gIn = Math.pow(10, this.p.gain / 20);
    const tg = this.tg, dq = this.dq;
    /* Liberación en dos etapas: una rápida para transitorios sueltos y una lenta
       para pasajes sostenidos. Manda la que MENOS reduce, que es la que suelta
       antes; así un pico aislado no deja el bus agachado medio segundo. */
    const r1 = Math.exp(-1 / (0.010 * this.sr));
    const r2 = Math.exp(-1 / (Math.max(5, this.p.rel) * 0.001 * this.sr));
    let grMax = 0;

    for (let i = 0; i < n; i++) {
      // pico enlazado entre canales: limitar cada uno por su cuenta desplaza el estéreo
      let pico = 0;
      for (let c = 0; c < nc; c++) {
        const x = (inp[Math.min(c, inp.length - 1)][i] || 0) * gIn;
        const a = x < 0 ? -x : x;
        if (a > pico) pico = a;
      }
      const obj = pico > techo ? techo / pico : 1;

      /* Mínimo deslizante sobre la ventana de look-ahead, con una cola monótona:
         `gNec` es la ganancia que necesitará la muestra que está a punto de salir
         de la línea de retardo, mirando ya todo lo que viene. Sin esto, una rampa
         apuntada a un pico lejano se la come otro más cercano y más alto, y el
         limitador se pasa justo donde importa. Es O(1) amortizado y no reserva. */
      const idx = this.k;
      tg[idx % N] = obj;
      while (this.qb > this.qa && tg[dq[this.qb - 1] % N] >= obj) this.qb--;
      /* Se hace sitio ANTES de escribir, no después: al revés la escritura se
         salía del array —y una escritura fuera de un Int32Array no avisa, se
         pierde—, la cola se quedaba sin su entrada nueva, el desalojo la
         vaciaba y `dq[qa]` devolvía undefined. De ahí salía un NaN que se
         quedaba pegado en la ganancia y enmudecía el máster hasta el final del
         render. Bastaba una señal que tocara 0 dBFS. */
      if (this.qb >= dq.length) {            // compacta sin reservar
        const largo = this.qb - this.qa;
        for (let z = 0; z < largo; z++) dq[z] = dq[this.qa + z];
        this.qa = 0; this.qb = largo;
      }
      dq[this.qb++] = idx;
      while (this.qa < this.qb && dq[this.qa] <= idx - N) this.qa++;
      const gNec = this.qa < this.qb ? tg[dq[this.qa] % N] : obj;

      /* El mínimo se mantiene durante toda la ventana, así que una bajada suave
         llega a tiempo: se reparte en un tercio del adelanto, lo justo para que
         no sea un escalón y sobre margen. */
      if (gNec < this.g) {
        const paso = (this.g - gNec) / Math.max(1, N / 3);
        this.g = Math.max(gNec, this.g - paso);
        this.env2 = this.g;
      } else {
        const e1 = gNec + (this.g - gNec) * r1;
        this.env2 = gNec + (this.env2 - gNec) * r2;
        this.g = Math.min(1, Math.max(e1, this.env2));
      }
      const red = this.g < 1 ? -20 * Math.log10(this.g) : 0;
      if (red > grMax) grMax = red;

      for (let c = 0; c < nc; c++) {
        const dl = this.dl[Math.min(c, 1)];
        const y = dl[this.w];
        dl[this.w] = (inp[Math.min(c, inp.length - 1)][i] || 0) * gIn;
        let z = y * this.g;
        // red de seguridad: el contrato es que NADA sale por encima del techo
        if (z > techo) z = techo; else if (z < -techo) z = -techo;
        out[c][i] = z;
      }
      this.w = this.w + 1 < N ? this.w + 1 : 0;
      this.k++;
    }

    this.grEnv = Math.max(grMax, this.grEnv * 0.82);
    /* El mensaje del medidor es siempre el mismo objeto: postMessage lo clona, y así no se reserva uno por mensaje en el hilo de audio (auditoría, 15-dic-2026). */
    if ((this.cuenta = (this.cuenta + 1) & 7) === 0) { const m = this.mMsg || (this.mMsg = { gr: 0 }); m.gr = this.grEnv; this.port.postMessage(m); }
    return true;
  }
}
registerProcessor('lim-proc', LimProcessor);

/* ============================ COMPRESOR CON CADENA LATERAL ============================
   El compresor era un `DynamicsCompressorNode` pelado: sin entrada externa, sin
   filtro de disparo, sin mezcla en paralelo y sin lectura de reducción. Un nodo
   nativo no puede tener cadena lateral —no la expone la especificación—, así que
   esto es un compresor propio con DOS entradas: la señal y el disparo.
   La detección va en dB y la balística se aplica sobre la ganancia, que es la
   forma que no depende del nivel absoluto de la señal.

   TRES MODELOS, el mando `model`: LIMPIO es ese compresor, con su umbral, su
   ratio, su rodilla, sus tiempos y su makeup; FET y ÓPTICO son `CompFet` y
   `CompOptico` (banner COMPRESORES FET Y ÓPTICO), que traen sus mandos y no
   tienen ninguno de esos seis. Lo que los rodea es de aquí y vale igual para
   los tres: la cadena lateral externa, su paso alto (el `hp` de los modelos),
   ESCUCHAR, la MEZCLA en paralelo y el medidor.
   LATENCIA: LIMPIO no tiene; FET y ÓPTICO corren a ×4 (`CompSobre`) y
   retrasan SOBRE4_LAT, y entonces su vía seca de la MEZCLA va por una línea
   de lo mismo (`sRet`) para que el paralelo no haga filtro de peine. La
   ficha lo declara con el MODELO (`compLatencia`, `latK`) y la PDC lo sigue
   deslizándose. Durante un fundido entre LIMPIO y uno de los otros suenan a
   la vez dos señales separadas 0,75 ms: 20 ms de peine en vez de un salto. */
/* CAMBIAR DE MODELO CON EL TRANSPORTE EN MARCHA. El que entra arranca parado,
   sin reducción, y el que sale podía estar quitando 10 dB: pasar de uno a otro
   de golpe es un escalón en la forma de onda. Así que el que entra corre
   primero COMP_PREVIO segundos SIN OÍRSE —con la señal de verdad, y así llega
   a la reducción que le toca— y después los dos se funden en COMP_FUNDIDO,
   con los pesos en S (`fundeS`). Entre FET y ÓPTICO son la misma señal
   comprimida de dos maneras, en fase, y sumadas no hacen hueco; entre LIMPIO
   y uno de ellos van separadas SOBRE4_LAT, y suena un peine de 20 ms. El que
   entra sube mientras los demás bajan al mismo paso, y durante el previo no se mueve nadie: la suma de los pesos no pasa
   nunca de uno ni llega a cero, y la salida se divide por ella. Por eso un
   cambio a medio fundido, hacia un tercero, tampoco hace hueco.
   Medido (probar_comp_modelos: un seno de 220 Hz a −6 dBFS, los tres
   comprimiendo de 6 a 13 dB, el modelo automatizado): el residuo tras una
   muesca a 220 Hz no pasa de 2,4e-4 en ningún cambio —el FET quieto ya da
   1,8e-4, su distorsión—; de golpe, un escalón de 0,01 a 0,8. Sin el previo, al
   volver del ÓPTICO a LIMPIO el nivel subía 3,5 dB por encima de donde se
   queda; con 30 ms, 0,9. Son los que tarda la célula del ÓPTICO en hacer el
   90 % de su ataque (34 ms, sus NOTAS). */
const COMP_PREVIO = 0.03, COMP_FUNDIDO = 0.02;          // s
/* EL FUNDIDO EN S. Los pesos avanzan en línea recta y se oyen con esta curva,
   3w² − 2w³, que sale de 0 y llega a 1 con pendiente cero y es simétrica: el
   peso del que entra y el del que sale siguen sumando uno. Entre dos vías en
   fase da lo mismo; pero cuando lo que se funde va separado —LIMPIO y FET en
   Compress, LIMPIO y un previo, el compresor encendido o apagado y el drive
   en el Labstrip, que cambian la latencia— la recta empezaba y acababa con un
   quiebro, y se veía: un tono de 200 Hz, separado 36 muestras, daba en la
   segunda diferencia hasta 2 veces la del régimen; en S, 1,03. 0 y 1 dan 0 y 1
   exactos, así que fuera de un fundido no cambia ni una muestra. */
function fundeS(w) { return w * w * (3 - 2 * w); }
class CompProcessor extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.p = { th: -18, ratio: 4, atk: 0.01, rel: 0.2, knee: 6, mk: 0, mix: 1, scHp: 20, det: 0, lis: 0 };
    this.sr = sampleRate;
    this.gDb = 0;            // reducción actual de LIMPIO, en dB (negativa o cero)
    this.rms = 0;
    this.hp1 = 0; this.hpY = 0;
    this.grEnv = 0; this.cuenta = 0;
    // uno de cada por nodo, hechos aquí: en process() no se reserva nada
    this.fet = new CompSobre(CompFet, sampleRate);
    this.opt = new CompSobre(CompOptico, sampleRate);
    this.sRet = [new WpRetardo(SOBRE4_LAT), new WpRetardo(SOBRE4_LAT)];
    /* El modelo con el que nace llega en las opciones del nodo y no por el
       puerto: un mensaje puede cruzar un bloque tarde, y entonces el nodo
       arrancaría fundiéndose desde LIMPIO. */
    const m0 = o && o.processorOptions ? +o.processorOptions.model : 0;
    this.mod = Math.max(0, Math.min(2, Math.round(m0) || 0));   // 0 LIMPIO · 1 FET · 2 ÓPTICO
    this.w = new Float64Array(3); this.w[this.mod] = 1;         // cuánto suena cada uno
    this.previo = 0;                                            // muestras que el entrante corre sin oírse
    this.nPrevio = Math.round(COMP_PREVIO * sampleRate);
    this.dW = 1 / Math.round(COMP_FUNDIDO * sampleRate);
    this.port.onmessage = e => {
      const m = e.data;
      if (m.t !== 'p') return;
      const k = m.k, v = +m.v;
      if (k === 'model') this.modelo(v);
      else if (k === 'fIn' || k === 'fOut' || k === 'fAtk' || k === 'fRel' || k === 'fRat') this.fet.set({ [k]: v });
      else if (k === 'oGan' || k === 'oRed' || k === 'oLim') this.opt.set({ [k]: v });
      else {
        this.p[k] = v;
        // el paso alto del disparo es uno para los tres
        if (k === 'scHp') { this.fet.set({ hp: v }); this.opt.set({ hp: v }); }
      }
    };
  }
  /* Un modelo que no suena está parado, y su estado es de la última vez que
     sonó: al volver arranca de cero, como recién puesto. */
  modelo(v) {
    const m = Math.max(0, Math.min(2, Math.round(v) || 0));
    if (m === this.mod) return;
    if (this.w[m] === 0) {
      if (m === 0) { this.gDb = 0; this.rms = 0; this.hp1 = 0; this.hpY = 0; }
      else if (m === 1) this.fet.reset();
      else this.opt.reset();
      this.previo = this.nPrevio;
    } else this.previo = 0;             // ya estaba sonando: se funde desde donde esté
    this.mod = m;
  }
  process(inputs, outputs) {
    const inp = inputs[0], sc = inputs[1], out = outputs[0];
    if (!out || !out.length) return true;
    const n = out[0].length, nc = out.length;
    if (!inp || !inp.length) { out.forEach(o => o.fill(0)); return true; }
    const p = this.p, w = this.w, fet = this.fet, opt = this.opt, mod = this.mod;
    const hayLateral = !!(sc && sc.length && sc[0] && sc[0].length);
    const th = p.th, ratio = Math.max(1, p.ratio), knee = Math.max(0, p.knee);
    const mk = Math.pow(10, p.mk / 20), mix = p.mix, lis = p.lis > 0.5;
    const aA = Math.exp(-1 / (Math.max(0.0002, p.atk) * this.sr));
    const aR = Math.exp(-1 / (Math.max(0.005, p.rel) * this.sr));
    // paso alto de un polo sobre la señal de disparo: quitar el grave del bombo
    // es lo que evita que el compresor bombee con cualquier nota baja
    const wc = Math.max(10, p.scHp) * 2 * Math.PI / this.sr;
    const aHp = 1 / (1 + wc);
    const rmsA = Math.exp(-1 / (0.010 * this.sr));
    const iL = inp[0], iR = inp[inp.length > 1 ? 1 : 0];
    const o1 = (mod + 1) % 3, o2 = (mod + 2) % 3;
    let quieto = this.previo === 0 && w[mod] === 1 && w[o1] === 0 && w[o2] === 0;
    let gr0 = 0, gr1 = 0, aMin = 1, conOpt = false;

    for (let i = 0; i < n; i++) {
      if (!quieto) {
        if (this.previo > 0) this.previo--;
        else {
          w[mod] = Math.min(1, w[mod] + this.dW);
          w[o1] = Math.max(0, w[o1] - this.dW);
          w[o2] = Math.max(0, w[o2] - this.dW);
          quieto = w[mod] === 1 && w[o1] === 0 && w[o2] === 0;
        }
      }
      const xL = iL[i] || 0, xR = iR[i] || 0;
      // la vía seca de FET y ÓPTICO, con su retraso; la línea va siempre al día
      const xdL = this.sRet[0].process(xL), xdR = this.sRet[1].process(xR);
      // la señal de disparo se suma a mono: comprimir cada canal por su cuenta
      // desplaza el estéreo, que es justo lo que no se quiere de un bus
      let clave = 0;
      if (hayLateral) { for (let c = 0; c < sc.length; c++) clave += sc[c][i] || 0; clave /= sc.length; }
      /* Cada modelo que suena —y el que entra, durante su previo— da su salida
         y lo que oye su detector, con su peso. Con un solo modelo el peso es 1
         y la suma sale idéntica, muestra a muestra, a la de ese modelo solo. */
      let s = 0, yL = 0, yR = 0, oye = 0, dL = 0, dR = 0;

      if (w[0] > 0 || mod === 0) {                // ---------------- LIMPIO
        let d = 0;
        if (hayLateral) d = clave;
        else { for (let c = 0; c < inp.length; c++) d += inp[c][i] || 0; d /= inp.length; }

        const xh = aHp * (this.hpY + d - this.hp1);
        this.hp1 = d; this.hpY = xh;

        let niv;
        if (p.det > 0.5) { this.rms = rmsA * this.rms + (1 - rmsA) * xh * xh; niv = Math.sqrt(this.rms); }
        else niv = xh < 0 ? -xh : xh;

        const dB = 20 * Math.log10(Math.max(niv, 1e-9));
        // rodilla blanda: interpolación cuadrática en el ancho de la rodilla
        let obj;                                        // reducción objetivo, en dB
        const sobre = dB - th;
        if (knee > 0 && sobre > -knee / 2 && sobre < knee / 2) {
          const x = sobre + knee / 2;
          obj = -(1 - 1 / ratio) * x * x / (2 * knee);
        } else if (sobre >= knee / 2) {
          obj = -(1 - 1 / ratio) * sobre;
        } else obj = 0;

        // la balística va sobre la ganancia: ataca cuando hay que reducir más
        const a = obj < this.gDb ? aA : aR;
        this.gDb = a * this.gDb + (1 - a) * obj;
        const g = Math.pow(10, this.gDb / 20);
        if (-this.gDb > gr0) gr0 = -this.gDb;
        const k0 = fundeS(w[0]);
        s += k0; yL += k0 * (xL * g * mk); yR += k0 * (xR * g * mk);
        dL += k0 * xL; dR += k0 * xR;
        /* ESCUCHAR saca lo que oye el detector, `xh`: la señal de disparo con
           su paso alto, sea la de la pista elegida o —en INTERNA— la del
           propio canal sumada a mono. En INTERNA también hay filtro de
           disparo, y es el mismo mando: sacar la entrada tal cual no dejaría
           oír lo que se está ajustando. */
        oye += k0 * xh;
      }
      /* FET y ÓPTICO son de REALIMENTACIÓN: su detector oye la salida de la
         célula, así que lo que ESCUCHAR saca de ellos es el disparo ya
         comprimido (`det`), con el mismo paso alto. */
      if (w[1] > 0 || mod === 1) {                // ---------------- FET
        fet.paso(xL, xR, clave, hayLateral, lis);
        const k1 = fundeS(w[1]);
        s += k1; yL += k1 * fet.yL; yR += k1 * fet.yR; oye += k1 * fet.det;
        dL += k1 * xdL; dR += k1 * xdR;
        if (fet.gr > gr1) gr1 = fet.gr;
      }
      if (w[2] > 0 || mod === 2) {                // ---------------- ÓPTICO
        opt.paso(xL, xR, clave, hayLateral, lis);
        const k2 = fundeS(w[2]);
        s += k2; yL += k2 * opt.yL; yR += k2 * opt.yR; oye += k2 * opt.det;
        dL += k2 * xdL; dR += k2 * xdR;
        if (opt.a < aMin) aMin = opt.a;             // su `gr` lleva un logaritmo: una vez por bloque
        conOpt = true;
      }

      const is = 1 / s;                           // la suma nunca es cero: ver COMP_PREVIO
      for (let c = 0; c < nc; c++) {
        if (lis) { out[c][i] = oye * is; continue; }
        out[c][i] = (c === 0 ? yL : yR) * is * mix + (c === 0 ? dL : dR) * is * (1 - mix);
      }
    }
    if (conOpt) opt.sano();

    /* Lectura de reducción para el medidor: la de cada modelo con su peso,
       cae despacio para poder leerla, y se manda cada ~8 bloques en vez de
       cada bloque. */
    const s = w[0] + w[1] + w[2];
    const grMax = (w[0] * gr0 + w[1] * gr1 + w[2] * (aMin < 1 ? -20 * Math.log10(aMin) : 0)) / s;
    this.grEnv = Math.max(grMax, this.grEnv * 0.86);
    if ((this.cuenta = (this.cuenta + 1) & 7) === 0) {   // el mensaje, siempre el mismo objeto (como el del Limit)
      const m = this.mMsg || (this.mMsg = { gr: 0, sc: 0 }); m.gr = this.grEnv; m.sc = hayLateral ? 1 : 0;
      this.port.postMessage(m);
    }
    return true;
  }
}
registerProcessor('comp-proc', CompProcessor);

